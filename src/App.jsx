import { useEffect, useRef, useCallback, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './App.css'
import { solveFromState, Direction } from './solver.js';


import initial_cube_state from './cube.json' assert { type: 'json' };
console.log(initial_cube_state);


// cube center peices fixed wrt its origin. Camera moves around the cube on mouse interaction (with help of OrbitControls)
// Fixed positions of center pieces
const POSITION_GREEN = [1, 0, 0]
const POSITION_BLUE = [-1, 0, 0]
const POSITION_YELLOW = [0, 1, 0]
const POSITION_WHITE = [ 0, -1, 0]
const POSITION_RED = [ 0, 0, 1]
const POSITION_ORANGE = [ 0, 0, -1]

const POSITION_MAP = {
  'G': POSITION_GREEN,
  'B': POSITION_BLUE,
  'Y': POSITION_YELLOW,
  'W': POSITION_WHITE,
  'R': POSITION_RED,
  'O': POSITION_ORANGE
}

const faceNormals = {
  'G': new THREE.Vector3(...POSITION_GREEN),  // Green
  'B': new THREE.Vector3(...POSITION_BLUE), // Blue
  'Y': new THREE.Vector3(...POSITION_YELLOW),  // Yellow
  'W': new THREE.Vector3(...POSITION_WHITE), // White
  'R': new THREE.Vector3(...POSITION_RED),  // Red
  'O': new THREE.Vector3(...POSITION_ORANGE)  // Orange
};


// Local normals for BoxGeometry material index order: +x, -x, +y, -y, +z, -z
const LOCAL_NORMALS = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 0, -1)
];


const OPPOSITE_FACES = {
  'G': 'B', 
  'B': 'G',
  'Y': 'W',
  'W': 'Y',
  'R': 'O',
  'O': 'R'
};

// define color orientations - depends on position
// const ORIENTATION_MAP = {
//   'G': [0, 0, 0],
//   'B': [0, Math.PI, 0],
//   'Y': [0, 0, Math.PI/2],
//   'W': [0, 0, -Math.PI/2],
//   'R': [0, -Math.PI/2, 0],
//   'O': [0, Math.PI/2, 0]
// }

// define colors
const GREEN = 0x00ff00
const BLUE = 0x0000ff
const YELLOW = 0xffff00
const WHITE = 0xffffff
const RED = 0xff0000
const ORANGE = 0xffa500

// define color map for state
const COLOR_MAP = {
  'G': GREEN,
  'B': BLUE,
  'Y': YELLOW,
  'W': WHITE,
  'R': RED,
  'O': ORANGE
}


// Subtle grid texture used to differentiate center stickers
function createCenterStickerTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // base
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  // light grid lines
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1;
  const step = 8;
  for (let x = 0; x <= size; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, size);
    ctx.stroke();
  }
  for (let y = 0; y <= size; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(size, y + 0.5);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

const CENTER_STICKER_TEXTURE = createCenterStickerTexture();


function makeCenterPiece(faceColor){

  const pieceGeometry = new THREE.BoxGeometry( 0.95, 0.95, 0.95);
  const faceColorMaterial = new THREE.MeshStandardMaterial({
    color: COLOR_MAP[faceColor],
    map: CENTER_STICKER_TEXTURE,
    metalness: 0.2,
    roughness: 0.55,
  });
  const greyMaterial = new THREE.MeshStandardMaterial({
    color: 0x222222,
    metalness: 0.1,
    roughness: 0.7,
  });

  // calculate face color index (+x, -x, +y, -y, +z, -z)
  const piecePosition = POSITION_MAP[faceColor]
  let faceColorIndex = 0
  for (let i = 0; i < piecePosition.length; i++) {
    if (piecePosition[i] == 1 ) faceColorIndex = i*2;
    if (piecePosition[i] == -1) faceColorIndex = i*2 + 1;
  } 

  // const centerPieceMaterials = [faceColorMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial];
  const centerPieceMaterials = [greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial];
  centerPieceMaterials[faceColorIndex] = faceColorMaterial;

  const centerPieceMesh = new THREE.Mesh(pieceGeometry, centerPieceMaterials);
  centerPieceMesh.castShadow = true;
  centerPieceMesh.receiveShadow = true;
  centerPieceMesh.position.set(...piecePosition);
  // centerPieceMesh.quaternion = new THREE.Quaternion(0, 0, 0, 1);
  // centerPieceMesh.rotation.set(...ORIENTATION_MAP[face_color]);
  // centerPieceMesh.rotation.setFromQuaternion(new THREE.Quaternion(0, 0, 0.7071068, 0.7071068));
  centerPieceMesh.name = faceColor;
  centerPieceMesh.userData.type = 'center';
  centerPieceMesh.userData.stickers = [
    { color: faceColor, localNormal: LOCAL_NORMALS[faceColorIndex].clone() }
  ];
  return centerPieceMesh;
}

function makeEdgePiece(frontFace, sideFace, frontColor, sideColor){

  const pieceGeometry = new THREE.BoxGeometry( 0.9, 0.9, 0.9);
  const frontColorMaterial = new THREE.MeshStandardMaterial({
    color: COLOR_MAP[frontColor],
    metalness: 0.15,
    roughness: 0.5,
  });
  const sideColorMaterial = new THREE.MeshStandardMaterial({
    color: COLOR_MAP[sideColor],
    metalness: 0.15,
    roughness: 0.5,
  });
  const greyMaterial = new THREE.MeshStandardMaterial({
    color: 0x222222,
    metalness: 0.1,
    roughness: 0.7,
  });

  // calculate face color index (+x, -x, +y, -y, +z, -z)
  const piecePosition = [POSITION_MAP[frontFace][0] + POSITION_MAP[sideFace][0], POSITION_MAP[frontFace][1] + POSITION_MAP[sideFace][1], POSITION_MAP[frontFace][2] + POSITION_MAP[sideFace][2]]
  let frontColorIndex = 0
  let sideColorIndex = 0
  for (let i = 0; i < 3; i++) {
    if (POSITION_MAP[frontFace][i] == 1 ) frontColorIndex = i*2;
    if (POSITION_MAP[frontFace][i] == -1) frontColorIndex = i*2 + 1;
    if (POSITION_MAP[sideFace][i] == 1 ) sideColorIndex = i*2;
    if (POSITION_MAP[sideFace][i] == -1) sideColorIndex = i*2 + 1;
  }

  // console.log(`\nAdding edge {front_face: ${frontFace}, side_face: ${sideFace}, front_color: ${frontColor}, side_color: ${sideColor}}`)
  // console.log(`piece_position: ${piecePosition}`)
  // console.log(`front_color_index: ${frontColorIndex}`)
  // console.log(`side_color_index: ${sideColorIndex}`)

  // const centerPieceMaterials = [faceColorMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial];
  const edgePieceMaterials = [greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial];
  edgePieceMaterials[frontColorIndex] = frontColorMaterial;
  edgePieceMaterials[sideColorIndex] = sideColorMaterial;

  const edgePieceMesh = new THREE.Mesh(pieceGeometry, edgePieceMaterials);
  edgePieceMesh.castShadow = true;
  edgePieceMesh.receiveShadow = true;
  edgePieceMesh.position.set(...piecePosition);
  edgePieceMesh.name = frontColor + sideColor
  edgePieceMesh.userData.type = 'edge';
  edgePieceMesh.userData.stickers = [
    { color: frontColor, localNormal: LOCAL_NORMALS[frontColorIndex].clone() },
    { color: sideColor, localNormal: LOCAL_NORMALS[sideColorIndex].clone() },
  ];
  return edgePieceMesh;
}

function makeCornerPiece(topFace, frontFace, rightFace, topColor, frontColor, rightColor){

  const pieceGeometry = new THREE.BoxGeometry( 0.9, 0.9, 0.9);
  const topColorMaterial = new THREE.MeshStandardMaterial({
    color: COLOR_MAP[topColor],
    metalness: 0.15,
    roughness: 0.5,
  });
  const frontColorMaterial = new THREE.MeshStandardMaterial({
    color: COLOR_MAP[frontColor],
    metalness: 0.15,
    roughness: 0.5,
  });
  const rightColorMaterial = new THREE.MeshStandardMaterial({
    color: COLOR_MAP[rightColor],
    metalness: 0.15,
    roughness: 0.5,
  });
  const greyMaterial = new THREE.MeshStandardMaterial({
    color: 0x222222,
    metalness: 0.1,
    roughness: 0.7,
  });

  // calculate face color index (+x, -x, +y, -y, +z, -z)
  const piecePosition = [
    POSITION_MAP[topFace][0] + POSITION_MAP[frontFace][0] + POSITION_MAP[rightFace][0], 
    POSITION_MAP[topFace][1] + POSITION_MAP[frontFace][1] + POSITION_MAP[rightFace][1], 
    POSITION_MAP[topFace][2] + POSITION_MAP[frontFace][2] + POSITION_MAP[rightFace][2]
  ]

  let topColorIndex = 0
  let frontColorIndex = 0
  let rightColorIndex = 0
  for (let i = 0; i < 3; i++) {
    if (POSITION_MAP[topFace][i] == 1 ) topColorIndex = i*2;
    if (POSITION_MAP[topFace][i] == -1) topColorIndex = i*2 + 1;
    if (POSITION_MAP[frontFace][i] == 1 ) frontColorIndex = i*2;
    if (POSITION_MAP[frontFace][i] == -1) frontColorIndex = i*2 + 1;
    if (POSITION_MAP[rightFace][i] == 1 ) rightColorIndex = i*2;
    if (POSITION_MAP[rightFace][i] == -1) rightColorIndex = i*2 + 1;
  }

  // console.log(`\nAdding corner {top_face: ${topFace}, front_face: ${frontFace}, side_face: ${rightFace}, top_color: ${topColor}, front_color: ${frontColor}, side_color: ${rightColor}}`)
  // console.log(`piece_position: ${piecePosition}`)
  // console.log(`top_color_index: ${topColorIndex}`)
  // console.log(`front_color_index: ${frontColorIndex}`)
  // console.log(`right_color_index: ${rightColorIndex}`)

  const cornerPieceMaterials = [greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial];
  cornerPieceMaterials[topColorIndex] = topColorMaterial;
  cornerPieceMaterials[frontColorIndex] = frontColorMaterial;
  cornerPieceMaterials[rightColorIndex] = rightColorMaterial;

  const cornerPieceMesh = new THREE.Mesh(pieceGeometry, cornerPieceMaterials);
  cornerPieceMesh.castShadow = true;
  cornerPieceMesh.receiveShadow = true;
  cornerPieceMesh.position.set(...piecePosition);
  cornerPieceMesh.name = topFace + frontFace + rightFace
  cornerPieceMesh.userData.type = 'corner';
  cornerPieceMesh.userData.stickers = [
    { color: topColor, localNormal: LOCAL_NORMALS[topColorIndex].clone() },
    { color: frontColor, localNormal: LOCAL_NORMALS[frontColorIndex].clone() },
    { color: rightColor, localNormal: LOCAL_NORMALS[rightColorIndex].clone() },
  ];
  return cornerPieceMesh;
}


function initializeCube(cube){
  const pieces = [];
  const addedPieces = new Set();

  for (let face_color in initial_cube_state){
    
    // add center pieces
    const centerPiece = makeCenterPiece(face_color);
    cube.add(centerPiece);
    pieces.push(centerPiece);

    // add edge pieces
    for (let neighbour_faces in initial_cube_state[face_color]){
      if (neighbour_faces.length == 1){
        const neighbour_color = neighbour_faces[0]
        if (addedPieces.has(face_color + neighbour_color)) continue;
        const edgePiece = makeEdgePiece(face_color, neighbour_color, initial_cube_state[face_color][neighbour_color], initial_cube_state[neighbour_color][face_color]);
        cube.add(edgePiece);
        pieces.push(edgePiece);

        // prevent edge piece adding twice for the two faces
        addedPieces.add(face_color + neighbour_color)
        addedPieces.add(neighbour_color + face_color)
      }
    }

    // add corner pieces
    for (let neighbour_faces in initial_cube_state[face_color]){
      if (neighbour_faces.length == 2){
        const frontColor = neighbour_faces[0]
        const rightColor = neighbour_faces[1]
        if (addedPieces.has(face_color + frontColor + rightColor)) continue;
        const cornerPiece = makeCornerPiece(face_color, frontColor, rightColor, initial_cube_state[face_color][neighbour_faces], initial_cube_state[frontColor][rightColor + face_color], initial_cube_state[rightColor][face_color + frontColor]);
        cube.add(cornerPiece);
        pieces.push(cornerPiece);

        // prevent corner piece adding thrice for the three faces
        addedPieces.add(face_color + frontColor + rightColor)
        addedPieces.add(frontColor + rightColor + face_color)
        addedPieces.add(rightColor + face_color + frontColor)
      }
    }
  }

  return pieces;
}


function rotateAroundWorldPoint(obj, point, axis, angle) {
  // Convert object position to world space
  obj.parent.updateMatrixWorld();
  obj.position.applyMatrix4(obj.parent.matrixWorld);

  // Do rotation in world space
  obj.position.sub(point);
  obj.position.applyAxisAngle(axis, angle);
  obj.position.add(point);

  // Convert position back to local space
  const invParent = new THREE.Matrix4().copy(obj.parent.matrixWorld).invert();
  obj.position.applyMatrix4(invParent);
  // Also rotate the object’s orientation
  obj.rotateOnWorldAxis(axis, angle);
}


function getBestMatchingFace(targetVector) {
  let maxDot = -Infinity;
  let bestFace = null;

  for (const face in faceNormals) {
    const dot = targetVector.dot(faceNormals[face]);
    if (dot > maxDot) {
      maxDot = dot;
      bestFace = face;
    }
  }
  return bestFace;
}


// Determine clockwise neighbor cycle [right, up, left, down] for a given center face
function getFaceClockwiseNeighbors(centerFace) {
  const N = faceNormals[centerFace];
  if (!N) return [];
  const upRef = Math.abs(N.y) > 0.99 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const rightVec = new THREE.Vector3().crossVectors(upRef, N).normalize();
  const upVec = new THREE.Vector3().crossVectors(N, rightVec).normalize();
  const rightFace = getBestMatchingFace(rightVec);
  const upFace = getBestMatchingFace(upVec);
  const leftFace = getBestMatchingFace(rightVec.clone().negate());
  const downFace = getBestMatchingFace(upVec.clone().negate());
  return [rightFace, upFace, leftFace, downFace];
}

// Order the two neighbor faces to the clockwise-adjacent order around the center face
function makeCornerKey(centerFace, neighborFaceA, neighborFaceB) {
  const cycle = getFaceClockwiseNeighbors(centerFace);
  const ia = cycle.indexOf(neighborFaceA);
  const ib = cycle.indexOf(neighborFaceB);
  if (ia === -1 || ib === -1) return neighborFaceA + neighborFaceB;
  const dCW = (ib - ia + 4) % 4; // clockwise distance from A to B in [right, up, left, down]
  if (dCW === 1) return neighborFaceA + neighborFaceB;
  if (dCW === 3) return neighborFaceB + neighborFaceA;
  // Opposites (should not occur for corners); fallback deterministic
  return neighborFaceA < neighborFaceB ? neighborFaceA + neighborFaceB : neighborFaceB + neighborFaceA;
}


function buildCubeStateFromPieces(pieces) {
  const state = {};

  const ensureFace = (face) => {
    if (!state[face]) state[face] = {};
  };

  for (const piece of pieces) {
    if (!piece.userData || !piece.userData.stickers) continue;

    const worldQuat = new THREE.Quaternion();
    piece.getWorldQuaternion(worldQuat);

    const stickerFacing = piece.userData.stickers.map((s) => {
      const worldNormal = s.localNormal.clone().applyQuaternion(worldQuat);
      const face = getBestMatchingFace(worldNormal);
      return { face, color: s.color };
    });

    if (piece.userData.type === 'center') {
      // Only to ensure face bucket exists
      ensureFace(stickerFacing[0].face);
      continue;
    }

    if (piece.userData.type === 'edge') {
      if (stickerFacing.length !== 2) continue;
      const [a, b] = stickerFacing;
      // For face a, neighbor is b.face with color a.color
      ensureFace(a.face);
      state[a.face][b.face] = a.color;
      // For face b, neighbor is a.face with color b.color
      ensureFace(b.face);
      state[b.face][a.face] = b.color;
      continue;
    }

    if (piece.userData.type === 'corner') {
      if (stickerFacing.length !== 3) continue;
      const [a, b, c] = stickerFacing;
      // For each face, key is ordered based on T-F-R convention per center face
      ensureFace(a.face);
      state[a.face][makeCornerKey(a.face, b.face, c.face)] = a.color;

      ensureFace(b.face);
      state[b.face][makeCornerKey(b.face, a.face, c.face)] = b.color;

      ensureFace(c.face);
      state[c.face][makeCornerKey(c.face, a.face, b.face)] = c.color;
      continue;
    }
  }

  return state;
}


export default function App() {
  const mountRef = useRef(null);
  const piecesRef = useRef([]);
  const animationStateRef = useRef({ isAnimating: false });
  const cubeRef = useRef(null);
  const controlsRef = useRef(null);
  const orientationRef = useRef({});
  const touchState = useRef({ timeout: null, lastTouch: { x: 0, y: 0 } });
  const isShufflingRef = useRef(false);
  const playbackRef = useRef({
    active: false,
    playing: false,
    moves: [],
    messages: [],
    currentIndex: -1, // index of last-applied move
    goToStart: false,
    goToEnd: false,
    queuedStep: null, // 'next' | 'prev' | null
  });
  const [playbackUI, setPlaybackUI] = useState({ active: false, playing: false, currentIndex: -1, total: 0 });
  const [statusMessage, setStatusMessage] = useState('');

  const syncPlaybackUI = useCallback(() => {
    const p = playbackRef.current;
    setPlaybackUI({ active: p.active, playing: p.playing, currentIndex: p.currentIndex, total: p.moves.length });
  }, []);

  const resetCube = useCallback(() => {
    if (!cubeRef.current) return;

    // Clear existing pieces from the cube object
    cubeRef.current.clear();
    
    // Re-initialize the cube with a fresh set of pieces
    const newPieces = initializeCube(cubeRef.current);
    piecesRef.current = newPieces;

    // Reset the camera position and zoom
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
    console.log("Cube and camera have been reset.");
  }, []);

  const rotateCubeFace = useCallback((face, isClockwise = true) => {
    if (!face) {
      console.warn("Rotate call ignored: face is not determined yet.");
      return;
    }
    if (animationStateRef.current.isAnimating) return;

    const pieces = piecesRef.current;
    const direction = isClockwise ? -1 : 1; // mathematical clockwise if different than visual clockwise
    const targetAngle = direction * (Math.PI / 2);

    const axis = faceNormals[face];
    if (!axis) {
      console.error("Invalid face provided for rotation:", face);
      return;
    }
    const point = new THREE.Vector3(0, 0, 0);
    
    // Select pieces on the specified face using dot product
    // A piece is on the face if its position vector has a strong component in the direction of the face normal.
    
    const piecesToAnimate = pieces.filter(p => p.position.dot(axis) > 0.5);

    console.log("Rotating pieces on face:", face, isClockwise ? "1": "-1");
    // console.log("Axis:", axis);
    // console.log("Pieces:", piecesToAnimate.map(p => [p.name, p.position.x, p.position.y, p.position.z]));
    // console.log("piece rotations:", piecesToAnimate.map(p => [p.name, p.rotation.x, p.rotation.y, p.rotation.z]));
    // console.log("piece:", piecesToAnimate);


    animationStateRef.current = {
      isAnimating: true,
      piecesToAnimate,
      axis,
      point,
      rotationProgress: 0,
      rotationTarget: Math.PI / 2,
      speed: targetAngle / 30, // Complete rotation in 30 frames
    };
  }, []);

  const shuffleCube = useCallback(async () => {
    if (isShufflingRef.current) return;
    isShufflingRef.current = true;

    const ABS_FACES = ['G', 'B', 'Y', 'W', 'R', 'O'];
    const NUM_MOVES = 20;

    const moves = [];
    let lastFace = null;
    for (let i = 0; i < NUM_MOVES; i++) {
      let face = ABS_FACES[Math.floor(Math.random() * ABS_FACES.length)];
      while (face === lastFace) {
        face = ABS_FACES[Math.floor(Math.random() * ABS_FACES.length)];
      }
      lastFace = face;
      const isPrime = Math.random() < 0.5;
      moves.push({ face, isClockwise: !isPrime });
    }

    const waitForAnimationDone = () => new Promise((resolve) => {
      const poll = () => {
        if (!animationStateRef.current.isAnimating) return resolve();
        requestAnimationFrame(poll);
      };
      poll();
    });

    for (const move of moves) {
      rotateCubeFace(move.face, move.isClockwise);
      await waitForAnimationDone();
    }

    isShufflingRef.current = false;
  }, [rotateCubeFace]);

  const stopPlaybackSession = useCallback(() => {
    if (!playbackRef.current.active) return;
    playbackRef.current = {
      active: false,
      playing: false,
      moves: [],
      currentIndex: -1,
      goToStart: false,
      goToEnd: false,
      queuedStep: null,
    };
    syncPlaybackUI();
  }, [syncPlaybackUI]);

  const beginSolve = useCallback(() => {
    if (animationStateRef.current.isAnimating) return;
    const state = buildCubeStateFromPieces(piecesRef.current);
    // Choose top face color for solver (keep consistent with Python: 'Y')
    const result = solveFromState(state, 'Y'); // returns { moves, messages }
    const moves = result.moves.map(([face, dir]) => ({ face, isClockwise: dir === Direction.CLOCKWISE }));
    const messages = Array.isArray(result.messages) ? result.messages : [];
    playbackRef.current = {
      active: true,
      playing: false,
      moves,
      messages,
      currentIndex: -1,
      goToStart: false,
      goToEnd: false,
      queuedStep: null,
    };
    // Show message for the first move (index 0), if any
    const firstMsg = messages.find(m => m.index === 0);
    setStatusMessage(firstMsg ? firstMsg.text : '');
    syncPlaybackUI();
  }, [syncPlaybackUI]);

  const handleReset = useCallback(() => {
    stopPlaybackSession();
    resetCube();
    setStatusMessage('');
  }, [resetCube, stopPlaybackSession]);

  const handleShuffle = useCallback(async () => {
    stopPlaybackSession();
    await shuffleCube();
    console.log("cube state:");
    const state = buildCubeStateFromPieces(piecesRef.current);
    let jsonString = JSON.stringify(state, null, 2);
    console.log(jsonString);
    setStatusMessage('');
  }, [shuffleCube, stopPlaybackSession]);

  const onPlayPause = useCallback(() => {
    const p = playbackRef.current;
    if (!p.active) return;
    if (p.currentIndex >= p.moves.length - 1) return; // nothing to play
    p.playing = !p.playing;
    syncPlaybackUI();
  }, [syncPlaybackUI]);

  const onNext = useCallback(() => {
    const p = playbackRef.current;
    if (!p.active) return;
    p.playing = false;
    if (p.currentIndex < p.moves.length - 1) p.queuedStep = 'next';
    syncPlaybackUI();
  }, [syncPlaybackUI]);

  const onPrev = useCallback(() => {
    const p = playbackRef.current;
    if (!p.active) return;
    p.playing = false;
    if (p.currentIndex >= 0) p.queuedStep = 'prev';
    syncPlaybackUI();
  }, [syncPlaybackUI]);

  const onFirst = useCallback(() => {
    const p = playbackRef.current;
    if (!p.active) return;
    p.playing = false;
    if (p.currentIndex >= 0) p.goToStart = true;
    syncPlaybackUI();
  }, [syncPlaybackUI]);

  const onLast = useCallback(() => {
    const p = playbackRef.current;
    if (!p.active) return;
    p.playing = false;
    if (p.currentIndex < p.moves.length - 1) p.goToEnd = true;
    syncPlaybackUI();
  }, [syncPlaybackUI]);

  useEffect(() => {
    const mountElement = mountRef.current;
    if (!mountElement) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      mountElement.clientWidth / mountElement.clientHeight,
      0.1,
      1000
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mountElement.clientWidth, mountElement.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mountElement.appendChild(renderer.domElement);

    // Lighting setup for depth and subtle highlights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x888888, 0.9);
    hemiLight.position.set(0, 2, 0);
    scene.add(hemiLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight1.position.set(3, 5, 4);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 1024;
    dirLight1.shadow.mapSize.height = 1024;
    dirLight1.shadow.camera.near = 0.5;
    dirLight1.shadow.camera.far = 20;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight2.position.set(-4, 3, -3);
    dirLight2.castShadow = false;
    scene.add(dirLight2);

    // Soft bounce light from below to lift bottom-facing colors
    const bounceLight = new THREE.PointLight(0xffffff, 0.55, 30);
    bounceLight.position.set(0, -3, 0);
    scene.add(bounceLight);

    // const material = new THREE.MeshNormalMaterial();

    // const axes = new THREE.AxesHelper();
    // axes.material.depthTest = false;
    // axes.renderOrder = 1;
    // cube.add(axes);

    const cube = new THREE.Object3D();
    cubeRef.current = cube;
    scene.add(cube)

    // console.log('cube children before')
    // console.log(cube.children)

    const pieces = initializeCube(cube);

    // Ground plane to catch soft shadows
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.ShadowMaterial({ opacity: 0.2 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.6;
    ground.receiveShadow = true;
    scene.add(ground);

    // console.log('cube children after')
    // console.log(cube.children)

    console.log("Cube Initialized");

    piecesRef.current = pieces;

    // fix camera at diagonal of Top, Front and Right Faces
    camera.position.x = 0;
    camera.position.y = 2;
    camera.position.z = 4;
    camera.lookAt(0, 0, 0);

    // camera.up.set(0,0,-1)

    // console.log("")

    // console.log("Camera rotation", camera.rotation, camera.getWorldDirection(new THREE.Vector3), camera.up)
    // camera.rotateOnAxis(new THREE.Vector3(1, 0, 0), Math.PI/4)
    // console.log(camera.localToWorld(new THREE.Vector3(0, 0, 0)))
    // console.log("Camera rotation after", camera.rotation, camera.getWorldDirection(new THREE.Vector3))


    function animate() {
      const animState = animationStateRef.current;

      if (animState.isAnimating) {
        const angleThisFrame = animState.speed;
        let rotationCompleted = false;

        // Check if we will overshoot the target angle
        if (animState.rotationProgress + Math.abs(angleThisFrame) >= animState.rotationTarget) {
          const remainingAngle = (animState.rotationTarget - animState.rotationProgress) * Math.sign(angleThisFrame);
          for (const piece of animState.piecesToAnimate) {
            rotateAroundWorldPoint(piece, animState.point, animState.axis, remainingAngle);
          }
          rotationCompleted = true;
        } else {
          // Continue the animation
          for (const piece of animState.piecesToAnimate) {
            rotateAroundWorldPoint(piece, animState.point, animState.axis, angleThisFrame);
          }
          animState.rotationProgress += Math.abs(angleThisFrame);
        }

        if (rotationCompleted) {
          // Snap pieces to the nearest whole number position to avoid floating point errors
          animState.piecesToAnimate.forEach(piece => {
            piece.position.round();
          });
          animState.isAnimating = false;
        }
      }

      // Playback runner: advance/rewind/step when not animating
      const p = playbackRef.current;
      if (p.active && !animationStateRef.current.isAnimating) {
        if (p.queuedStep === 'next' && p.currentIndex < p.moves.length - 1) {
          const nextIndex = p.currentIndex + 1;
          const msg = p.messages.find(m => m.index === nextIndex);
          if (msg) setStatusMessage(msg.text);
          const move = p.moves[nextIndex];
          rotateCubeFace(move.face, move.isClockwise);
          p.currentIndex += 1;
          p.queuedStep = null;
          if (p.currentIndex >= p.moves.length - 1) {
            p.playing = false;
            setStatusMessage('Solved!');
          }
          syncPlaybackUI();
        } else if (p.queuedStep === 'prev' && p.currentIndex >= 0) {
          // Before reversing, show message aligned to the move being undone index
          const msg = p.messages.find(mo => mo.index === p.currentIndex);
          if (msg) setStatusMessage(msg.text); else setStatusMessage('');
          const m = p.moves[p.currentIndex];
          rotateCubeFace(m.face, !m.isClockwise);
          p.currentIndex -= 1;
          p.queuedStep = null;
          syncPlaybackUI();
        } else if (p.goToStart && p.currentIndex >= 0) {
          const msg = p.messages.find(mo => mo.index === p.currentIndex);
          if (msg) setStatusMessage(msg.text); else setStatusMessage('');
          const m = p.moves[p.currentIndex];
          rotateCubeFace(m.face, !m.isClockwise);
          p.currentIndex -= 1;
          if (p.currentIndex < 0) p.goToStart = false;
          syncPlaybackUI();
        } else if (p.goToEnd && p.currentIndex < p.moves.length - 1) {
          const nextIndex = p.currentIndex + 1;
          const msg = p.messages.find(m => m.index === nextIndex);
          if (msg) setStatusMessage(msg.text);
          const move = p.moves[nextIndex];
          rotateCubeFace(move.face, move.isClockwise);
          p.currentIndex += 1;
          if (p.currentIndex >= p.moves.length - 1) {
            p.goToEnd = false;
            p.playing = false;
            setStatusMessage('Solved!');
          }
          syncPlaybackUI();
        } else if (p.playing && p.currentIndex < p.moves.length - 1) {
          const nextIndex = p.currentIndex + 1;
          const msg = p.messages.find(m => m.index === nextIndex);
          if (msg) setStatusMessage(msg.text);
          const move = p.moves[nextIndex];
          rotateCubeFace(move.face, move.isClockwise);
          p.currentIndex += 1;
          if (p.currentIndex >= p.moves.length - 1) {
            p.playing = false;
            setStatusMessage('Solved!');
          }
          syncPlaybackUI();
        }
      }

      renderer.render( scene, camera );
    }
    renderer.setAnimationLoop( animate );

    const controls = new OrbitControls( camera, renderer.domElement );
    controlsRef.current = controls;

    const updateCameraOrientation = () => {
      const cameraDirection = new THREE.Vector3();
      camera.getWorldDirection(cameraDirection); // Points into the scene (away from camera)

      // 1. Find the front face (most aligned with where the camera is looking)
      const frontVector = cameraDirection.clone().negate(); // Vector from cube center to camera
      const frontFace = getBestMatchingFace(frontVector);
      const frontNormal = faceNormals[frontFace];

      let upFace, rightFace;

      // Handle the special case where the camera is looking at the top or bottom faces
      if (Math.abs(frontNormal.y) > 0.99) { // Is front face Y or W?
        // When looking top-down, the camera's local "right" determines the right face.
        const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        rightFace = getBestMatchingFace(cameraRight);

        // Up face is then derived from the cross product of front and right.
        const upNormal = new THREE.Vector3().crossVectors(frontNormal, faceNormals[rightFace]);
        upFace = getBestMatchingFace(upNormal);

      } else { // Handle side views
        // 2. Determine a stable "up" direction relative to the front face using projection
        const cameraUp = camera.up.clone(); // World up (0,1,0)
        const projectedUp = cameraUp.sub(frontNormal.clone().multiplyScalar(cameraUp.dot(frontNormal))).normalize();
        upFace = getBestMatchingFace(projectedUp);

        // 3. Determine the "right" face using the cross product of up and front
        const rightNormal = new THREE.Vector3().crossVectors(faceNormals[upFace], frontNormal);
        rightFace = getBestMatchingFace(rightNormal);
      }
      
      orientationRef.current = {
        'F': frontFace,
        'U': upFace,
        'R': rightFace,
        'B': OPPOSITE_FACES[frontFace],
        'D': OPPOSITE_FACES[upFace],
        'L': OPPOSITE_FACES[rightFace],
      };

      // console.log(`Front: ${frontFace}, Up: ${upFace}, Right: ${rightFace}`);
    };

    controls.addEventListener('change', updateCameraOrientation);
    updateCameraOrientation(); // Log the initial facing face

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    function onCanvasMouseDown(event) {
      // Prevent the browser's default context menu on right-click
      event.preventDefault();

      // Prevent starting a new animation while one is in progress
      if (animationStateRef.current.isAnimating) return;
      // Disable manual interactions during playback session
      if (playbackRef.current.active) return;

      // Determine rotation direction: true for left-click, false for right-click
      const isClockwise = event.button === 0;
      
      handleInteraction(event.clientX, event.clientY, isClockwise);
    }

    function onCanvasTouchStart(event) {
      // Prevent scrolling or other default touch actions
      if (event.touches.length !== 1) return;
      event.preventDefault();
      
      if (animationStateRef.current.isAnimating) return;
      if (playbackRef.current.active) return;

      const touch = event.touches[0];

      // Double-tap detection
      if (touchState.current.timeout) {
        const dx = touch.clientX - touchState.current.lastTouch.x;
        const dy = touch.clientY - touchState.current.lastTouch.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // If the second tap is close to the first one
        if (distance < 30) { 
          clearTimeout(touchState.current.timeout);
          touchState.current.timeout = null;
          // This is a double-tap: rotate anti-clockwise
          handleInteraction(touch.clientX, touch.clientY, false); 
        }
      } else { // This is the first tap (or a tap after the timeout)
        touchState.current.lastTouch = { x: touch.clientX, y: touch.clientY };
        // Wait to see if a second tap occurs
        touchState.current.timeout = setTimeout(() => {
          // Timeout expired: it's a single-tap, rotate clockwise
          handleInteraction(touch.clientX, touch.clientY, true);
          touchState.current.timeout = null;
        }, 300);
      }
    }

    function handleInteraction(x, y, isClockwise) {
      // Calculate mouse/touch position in normalized device coordinates (-1 to +1)
      const rect = mountElement.getBoundingClientRect();
      mouse.x = ((x - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((y - rect.top) / rect.height) * 2 + 1;

      // Update the picking ray with the camera and mouse/touch position
      raycaster.setFromCamera(mouse, camera);

      // Find all objects intersecting the picking ray
      const intersects = raycaster.intersectObjects(piecesRef.current);

      if (intersects.length > 0) {
        const intersect = intersects[0];
        
        // The normal of the clicked face, transformed into world space
        const worldNormal = intersect.face.normal.clone().applyQuaternion(intersect.object.quaternion).round();
        const clickedFace = getBestMatchingFace(worldNormal);
        
        console.log(`Clicked on face: ${clickedFace}, Clockwise: ${isClockwise}`);
        rotateCubeFace(clickedFace, isClockwise);
      }
    }

    mountElement.addEventListener('mousedown', onCanvasMouseDown);
    mountElement.addEventListener('touchstart', onCanvasTouchStart, { passive: false });
    // Disable context menu on the canvas to allow for right-click interaction
    mountElement.addEventListener('contextmenu', (event) => event.preventDefault());

    // controls.enableDamping = true;

    const resizeObserver = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = mountElement;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
    });
    resizeObserver.observe(mountElement);


    return () => {
      mountElement.removeEventListener('mousedown', onCanvasMouseDown);
      mountElement.removeEventListener('touchstart', onCanvasTouchStart);
      mountElement.removeEventListener('contextmenu', (event) => event.preventDefault());
      controls.removeEventListener('change', updateCameraOrientation);
      resizeObserver.disconnect();
      renderer.dispose();
      if (typeof material !== 'undefined') 
        material.dispose();
      if (typeof materials !== 'undefined')
        materials.forEach(material => material.dispose());
      if (renderer.domElement && renderer.domElement.parentNode === mountElement) {
        mountElement.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="app-container">
      <h1 className="title">Rubiks Cube</h1>
      <div className="main-content">
        <div ref={mountRef} className="cube-container" />
        <div className="control-panel">
          {statusMessage && (
            <div className="status-message">{statusMessage}</div>
          )}
          <div className="action-buttons">
            <button onClick={beginSolve}>Solve</button>
            <button onClick={handleShuffle}>Shuffle</button>
            <button onClick={handleReset}>Reset</button>
          </div>
          {playbackUI.active && (
            <div className="playback-controls">
              <div className="move-indicator">Move {Math.max(0, playbackUI.currentIndex + 1)} / {playbackUI.total}</div>
              <button onClick={onFirst} disabled={!playbackUI.active || playbackUI.currentIndex < 0}>{"|<"}</button>
              <button onClick={onPrev} disabled={!playbackUI.active || playbackUI.currentIndex < 0}>{"<"}</button>
              <button onClick={onPlayPause} disabled={playbackUI.currentIndex >= playbackUI.total - 1}>{playbackUI.playing ? 'Pause' : 'Play'}</button>
              <button onClick={onNext} disabled={!playbackUI.active || playbackUI.currentIndex >= playbackUI.total - 1}>{">"}</button>
              <button onClick={onLast} disabled={!playbackUI.active || playbackUI.currentIndex >= playbackUI.total - 1}>{">|"}</button>
            </div>
          )}
          <div className="instructions">
            <div><span className="control-label">Mouse:</span> Left/Right click a face to rotate.</div>
            <div><span className="control-label">Touch:</span> Tap/Double-tap a face to rotate.</div>
            <div><span className="control-label">Buttons:</span> Rotate faces from the current perspective.</div>
          </div>
          <div className="rotation-buttons">
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['F'])}>F</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['F'], false)}>F'</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['R'])}>R</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['R'], false)}>R'</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['L'])}>L</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['L'], false)}>L'</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['U'])}>U</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['U'], false)}>U'</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['D'])}>D</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['D'], false)}>D'</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['B'])}>B</button>
            <button disabled={playbackUI.active} onClick={() => rotateCubeFace(orientationRef.current['B'], false)}>B'</button>
          </div>
        </div>
      </div>
    </div>
  );
}

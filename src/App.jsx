import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './App.css'



// function readInitialCube(){
//   import jsonData from './data/sample.json' assert { type: 'json' };
//   console.log(jsonData);
// }

import initial_cube_state from './cube.json' assert { type: 'json' };
console.log(initial_cube_state['W']);


// cube center peices fixed wrt its origin. Camera moves around the cube on mouse interaction (with help of OrbitControls)
// Fixed positions of center pieces
const POSITION_GREEN = [ 1, 0, 0]
const POSITION_BLUE = [ -1, 0, 0]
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

// define color orientations - depends on position
const ORIENTATION_MAP = {
  'G': [0, 0, 0],
  'B': [0, Math.PI, 0],
  'Y': [0, 0, Math.PI/2],
  'W': [0, 0, -Math.PI/2],
  'R': [0, -Math.PI/2, 0],
  'O': [0, Math.PI/2, 0]
}

// define colors
const GREEN = 0x00ff00
const BLUE = 0x0000ff
const YELLOW = 0xffff00
const WHITE = 0xfffff0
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


function makeCenterPiece(faceColor){

  const pieceGeometry = new THREE.BoxGeometry( 0.95, 0.95, 0.95);
  const faceColorMaterial = new THREE.MeshPhongMaterial({emissive: COLOR_MAP[faceColor]});
  const greyMaterial = new THREE.MeshPhongMaterial({emissive: 0x808080});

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
  centerPieceMesh.position.set(...piecePosition);
  // centerPieceMesh.quaternion = new THREE.Quaternion(0, 0, 0, 1);
  // centerPieceMesh.rotation.set(...ORIENTATION_MAP[face_color]);
  // centerPieceMesh.rotation.setFromQuaternion(new THREE.Quaternion(0, 0, 0.7071068, 0.7071068));
  centerPieceMesh.name = faceColor;
  return centerPieceMesh;
}

function makeEdgePiece(frontFace, sideFace, frontColor, sideColor){

  const pieceGeometry = new THREE.BoxGeometry( 0.9, 0.9, 0.9);
  const frontColorMaterial = new THREE.MeshPhongMaterial({emissive: COLOR_MAP[frontColor]});
  const sideColorMaterial = new THREE.MeshPhongMaterial({emissive: COLOR_MAP[sideColor]});
  const greyMaterial = new THREE.MeshPhongMaterial({emissive: 0x808080});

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

  console.log(`\nAdding edge {front_face: ${frontFace}, side_face: ${sideFace}, front_color: ${frontColor}, side_color: ${sideColor}}`)
  console.log(`piece_position: ${piecePosition}`)
  console.log(`front_color_index: ${frontColorIndex}`)
  console.log(`side_color_index: ${sideColorIndex}`)

  // const centerPieceMaterials = [faceColorMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial];
  const edgePieceMaterials = [greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial];
  edgePieceMaterials[frontColorIndex] = frontColorMaterial;
  edgePieceMaterials[sideColorIndex] = sideColorMaterial;

  const edgePieceMesh = new THREE.Mesh(pieceGeometry, edgePieceMaterials);
  edgePieceMesh.position.set(...piecePosition);
  edgePieceMesh.name = frontColor + sideColor
  return edgePieceMesh;
}

function makeCornerPiece(topFace, frontFace, rightFace, topColor, frontColor, rightColor){

  const pieceGeometry = new THREE.BoxGeometry( 0.9, 0.9, 0.9);
  const topColorMaterial = new THREE.MeshPhongMaterial({emissive: COLOR_MAP[topColor]});
  const frontColorMaterial = new THREE.MeshPhongMaterial({emissive: COLOR_MAP[frontColor]});
  const rightColorMaterial = new THREE.MeshPhongMaterial({emissive: COLOR_MAP[rightColor]});
  const greyMaterial = new THREE.MeshPhongMaterial({emissive: 0x808080});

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

  console.log(`\nAdding corner {top_face: ${topFace}, front_face: ${frontFace}, side_face: ${rightFace}, top_color: ${topColor}, front_color: ${frontColor}, side_color: ${rightColor}}`)
  console.log(`piece_position: ${piecePosition}`)
  console.log(`top_color_index: ${topColorIndex}`)
  console.log(`front_color_index: ${frontColorIndex}`)
  console.log(`right_color_index: ${rightColorIndex}`)

  const cornerPieceMaterials = [greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial, greyMaterial];
  cornerPieceMaterials[topColorIndex] = topColorMaterial;
  cornerPieceMaterials[frontColorIndex] = frontColorMaterial;
  cornerPieceMaterials[rightColorIndex] = rightColorMaterial;

  const cornerPieceMesh = new THREE.Mesh(pieceGeometry, cornerPieceMaterials);
  cornerPieceMesh.position.set(...piecePosition);
  cornerPieceMesh.name = topFace + frontFace + rightFace
  return cornerPieceMesh;
}


function makeCube(scene, cube_state){
  // const cube = new THREE.Mesh(geometry, materials);
  
  const Cube = new THREE.Object3D();
  scene.add(Cube)

  for (let face_color in cube_state){
    let centerPiece = makeCenterPiece(face_color);
    Cube.add(centerPiece);
  }
}

function rotateFace(pieces, point, axis){
  const angle = Math.PI / 2; // 45 degrees

  for (let piece of pieces){
    // Move object relative to point
    piece.position.sub(point);

    // Apply rotation
    piece.position.applyAxisAngle(axis, angle);

    // Move it back
    piece.position.add(point);
    piece.rotation.z += angle;
  }
  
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


export default function App() {
  const mountRef = useRef(null);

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

    mountElement.appendChild(renderer.domElement);

    // add light to scene
    const color = 0xFFFF00;
    const intensity = 3;
    
    // const light = new THREE.SpotLight(color, 5);
    // light.position.set(0, 0, 0);
    // scene.add(light);

    // const light2 = new THREE.DirectionalLight(0xFFFFFF, 1);
    // light2.position.set(4, 4, 4);
    // scene.add(light2);
    

    // const light3 = new THREE.DirectionalLight(color, intensity);
    // light3.position.set(4, -4, -4);
    // scene.add(light3);

    // const light4 = new THREE.DirectionalLight(color, intensity);
    // light4.position.set(-1, -2, -4);
    // scene.add(light4);

    const geometry = new THREE.BoxGeometry(1, 1, 1);
    // const material = new THREE.MeshNormalMaterial();
    // const material = new THREE.MeshBasicMaterial( { color: 0x00ff00 } );
    
    // material with shades
    // const material = new THREE.MeshPhongMaterial({color: 0x44aa88});

    // const cube = new THREE.Mesh(geometry, material);

    // const materials = [
    //   new THREE.MeshBasicMaterial({ color: 0x00ff00 }), // +x -> green
    //   new THREE.MeshBasicMaterial({ color: 0x0000ff }), // -x -> blue
    //   new THREE.MeshBasicMaterial({ color: 0xffff00 }), // +y -> yellow
    //   new THREE.MeshBasicMaterial({ color: 0xfffff0 }), // -y -> white
    //   new THREE.MeshBasicMaterial({ color: 0xff0000 }), // +z -> red
    //   new THREE.MeshBasicMaterial({ color: 0xffa500 }), // -z -> orange
    // ];
    
    // const cube = new THREE.Mesh(geometry, materials);
    
    // const axes = new THREE.AxesHelper();
    // axes.material.depthTest = false;
    // axes.renderOrder = 1;
    // cube.add(axes);

    // scene.add(cube);

    // makeCube(scene);

    const cube = new THREE.Object3D();
    scene.add(cube)

    const pieces = [];
    const seen = new Set();
    for (let face_color in initial_cube_state){
      const centerPiece = makeCenterPiece(face_color);
      cube.add(centerPiece);
      pieces.push(centerPiece);

      // add edges
      for (let neighbour_faces in initial_cube_state[face_color]){
        if (neighbour_faces.length == 1){
          const neighbour_color = neighbour_faces[0]
          if (seen.has(face_color + neighbour_color)) continue;
          const edgePiece = makeEdgePiece(face_color, neighbour_color, initial_cube_state[face_color][neighbour_color], initial_cube_state[neighbour_color][face_color]);
          cube.add(edgePiece);
          pieces.push(edgePiece);

          // prevent edge piece adding twice for the two faces
          seen.add(face_color + neighbour_color)
          seen.add(neighbour_color + face_color)
        }
      }

      // add corners
      for (let neighbour_faces in initial_cube_state[face_color]){
        if (neighbour_faces.length == 2){
          const frontColor = neighbour_faces[0]
          const rightColor = neighbour_faces[1]
          if (seen.has(face_color + frontColor + rightColor)) continue;
          const cornerPiece = makeCornerPiece(face_color, frontColor, rightColor, initial_cube_state[face_color][neighbour_faces], initial_cube_state[frontColor][rightColor + face_color], initial_cube_state[rightColor][face_color + frontColor]);
          cube.add(cornerPiece);
          pieces.push(cornerPiece);

          // prevent corner piece adding thrice for the three faces
          seen.add(face_color + frontColor + rightColor)
          seen.add(frontColor + rightColor + face_color)
          seen.add(rightColor + face_color + frontColor)
        }
      }
    }

    

    console.log('piece count', pieces.length)
    console.log(pieces[2], pieces[2].getWorldPosition(new THREE.Vector3))

    // console.log('front_pieces', pieces.filter(piece => piece.position.z === 1).map(x => [x.name, x.position, x.rotation]))

    const front_pieces = pieces.filter(piece => piece.position.z === 1);
    const top_pieces = pieces.filter(piece => piece.position.y === 1);
    const right_pieces = pieces.filter(piece => piece.position.x === 1);

    let axis = new THREE.Vector3(...POSITION_RED); //
    let point = new THREE.Vector3(...POSITION_RED); // Origin of rotation
    console.log('rotating face', pieces.filter(piece => piece.position.z === 1))
    // rotateFace(pieces.filter(piece => piece.position.z === 1), point, axis)
    for(let piece of pieces.filter(piece => Math.round(piece.position.z*100) === 100)){
      rotateAroundWorldPoint(piece, point, axis, Math.PI/2)
    }
    

    console.log('front_pieces after', front_pieces.map(x => [x.name, x.getWorldPosition(new THREE.Vector3), x.position, x.rotation]))

    // cube.rotation.z = Math.PI/2;

    axis = new THREE.Vector3(...POSITION_GREEN); //
    point = new THREE.Vector3(...POSITION_GREEN); // Origin of rotation
    // rotateFace(pieces.filter(piece => piece.position.z === 1), point, axis)
    for(let piece of pieces.filter(piece => Math.round(piece.position.x*100) === 100)){
      rotateAroundWorldPoint(piece, point, axis, Math.PI/2)
    }

    // console.log('front_pieces after', front_pieces.map(x => [x.name, x.getWorldPosition(new THREE.Vector3), x.position, x.rotation]))

    // axis = new THREE.Vector3(...POSITION_GREEN); //
    // point = new THREE.Vector3(...POSITION_GREEN); // Origin of rotation
    // console.log('rotating face', pieces.map(p => [p.name, p.position.x, p.position.y, p.position.z]))
    // rotateFace(pieces.filter(piece => Math.round(piece.position.x*100) === 100), point, axis)

    

    // cube.remove(...front_pieces)

    // const rotationFace = new THREE.Object3D()
    // rotationFace.add(...front_pieces)
    // scene.add(rotationFace)

    // rotationFace.rotation.z += Math.PI/2;

    // console.log('front_pieces after', front_pieces.map(x => [x.name, x.getWorldPosition(new THREE.Vector3), x.rotation]))
    // rotationFace.remove(...front_pieces)
    // cube.add(...front_pieces)
    // console.log('front_pieces after2', front_pieces.map(x => [x.name, x.getWorldPosition(new THREE.Vector3), x.rotation]))
    // rotationFace.rotation.z += Math.PI/2;

    // rotationFace.remove(...front_pieces)
    // console.log("top pieces", top_pieces.map(x => [x.name, x.position, x.getWorldPosition(new THREE.Vector3), x.rotation]))
    // rotationFace.add(...top_pieces)

    // console.log('top_pieces', top_pieces.map(x => x.position))


    // scene.remove(rotationFace)
    // cube.remove(...top_pieces)
    // const rotationFace2 = new THREE.Object3D()
    // rotationFace2.add(...top_pieces)
    // scene.add(rotationFace2)
    // rotationFace2.rotation.y += Math.PI/2;

    // fix camera at diagonal of Top, Front and Right Faces
    camera.position.x = 2;
    camera.position.y = 2;
    camera.position.z = 4;
    camera.lookAt(0, 0, 0);

    let counterNinetyDegree = 0

    function animate() {

      // for(let piece of pieces.filter(piece => Math.round(piece.position.x*100) === 100)){
      //   rotateAroundWorldPoint(piece, point, axis, Math.PI/150)
      // }
      // cube.rotation.x += 0.01;
      // cube.rotation.y += 0.01;
      // rotationFace.rotation.z += 0.01;
      // front_pieces.forEach(piece => piece.rotation.z += 0.01);
      // front_pieces.forEach(piece => piece.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), 0.01));
      // rotateFace(front_pieces)
      
      // if (Math.round(front_pieces[0].rotation.z*100) % Math.round(Math.PI/2*100) == 0) console.log("Completed 1 cycle", front_pieces[0].rotation);
      // if (front_pieces[0].rotation.z == 1.0) console.log("Completed 1 cycle");
      // if (counterNinetyDegree == 10) console.log("Completed 1 cycle", front_pieces[0].rotation);
      counterNinetyDegree += 1;

      renderer.render( scene, camera );
    }
    renderer.setAnimationLoop( animate );

    const controls = new OrbitControls( camera, renderer.domElement );
    // controls.enableDamping = true;

    const handleResize = () => {
      const { clientWidth, clientHeight } = mountElement;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
    };
    window.addEventListener('resize', handleResize);


    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      geometry.dispose();
      if (typeof material !== 'undefined') 
        material.dispose();
      if (typeof materials !== 'undefined')
        materials.forEach(material => material.dispose());
      if (renderer.domElement && renderer.domElement.parentNode === mountElement) {
        mountElement.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <><div ref={mountRef} style={{ width: '100%', height: '100%' }} /></>;
}

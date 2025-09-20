// Rubik's Cube solver ported from Python (cube.py, solver.py) to JavaScript
// Representation matches App.jsx buildCubeStateFromPieces:
// state[face][neighbor] = colorLetter for edges, and
// state[face][cornerKey] = colorLetter for corners, where
// cornerKey is an ordered two-neighbor string using clockwise order around the center face.

export const Direction = { CLOCKWISE: 1, ANTICLOCKWISE: -1 };

export const OPPOSITES = {
  'W': 'Y', 'Y': 'W',
  'B': 'G', 'G': 'B',
  'R': 'O', 'O': 'R',
};

const COLOR_NAMES = {
  'W': 'White',
  'Y': 'Yellow',
  'B': 'Blue',
  'G': 'Green',
  'R': 'Red',
  'O': 'Orange',
};

// Triplets (top, front, right) define relative orientation around a top face
const TRIPLETS = [];

function initializeTriplets() {
  const addTripletsForColor = (color) => {
    for (let i = 0; i < 3; i++) {
      const [top, front, right] = TRIPLETS[TRIPLETS.length - 1];
      if (top !== color) throw new Error('Invalid triplet');
      TRIPLETS.push([top, right, OPPOSITES[front]]);
    }
  };

  TRIPLETS.push(['Y', 'R', 'G']);
  addTripletsForColor('Y');

  TRIPLETS.push(['R', 'G', 'Y']);
  addTripletsForColor('R');

  TRIPLETS.push(['G', 'Y', 'R']);
  addTripletsForColor('G');

  TRIPLETS.push(['W', 'B', 'O']);
  addTripletsForColor('W');

  TRIPLETS.push(['B', 'O', 'W']);
  addTripletsForColor('B');

  TRIPLETS.push(['O', 'W', 'B']);
  addTripletsForColor('O');
}

initializeTriplets();

export function getClockwiseTripletsForFace(color) {
  const colorTriplets = TRIPLETS.filter((t) => t[0] === color);
  const clockwise = [colorTriplets[0]];
  for (let i = 0; i < 3; i++) {
    const [prevTop, prevFront, prevRight] = clockwise[clockwise.length - 1];
    for (const [t, f, r] of colorTriplets.slice(1)) {
      if (r === prevFront) {
        clockwise.push([t, f, r]);
        break;
      }
    }
  }
  if (clockwise.length !== 4) throw new Error('Invalid triplets');
  return clockwise;
}

// For a center face, create a clockwise cycle of its four side neighbors as [front, right, back, left]
function getNeighborCycle(center) {
  const [_, f, r] = getClockwiseTripletsForFace(center)[0];
  return [f, r, OPPOSITES[f], OPPOSITES[r]];
}

// Build ordered corner key for a center face, from two neighbor faces a,b using clockwise order
function makeCornerKey(center, a, b) {
  const cycle = getNeighborCycle(center);
  const ia = cycle.indexOf(a);
  const ib = cycle.indexOf(b);
  if (ia === -1 || ib === -1) return a + b;
  const dCW = (ib - ia + 4) % 4;
  if (dCW === 1) return a + b;
  if (dCW === 3) return b + a;
  return a < b ? a + b : b + a;
}

function deepCloneState(state) {
  const clone = {};
  for (const f in state) {
    clone[f] = { ...state[f] };
  }
  return clone;
}

// Rotate cube state around color (face letter) with direction (+1 or -1)
export function rotate(state, color, direction = Direction.CLOCKWISE) {
  const orig = deepCloneState(state);
  const triplets = getClockwiseTripletsForFace(color);

  if (direction === Direction.CLOCKWISE) {
    let prev = triplets[triplets.length - 1];
    for (const triplet of triplets) {
      const [top, front, right] = triplet; // top === color
      const back = prev[2];

      // front edge of center face comes from previous right edge
      state[color][front] = orig[color][right];
      // reciprocal edge on neighbor
      state[front][color] = orig[right][color];

      // Corner stickers around center face
      state[color][makeCornerKey(color, front, right)] = orig[color][makeCornerKey(color, right, back)];

      // Neighbor corner stickers
      state[front][makeCornerKey(front, right, color)] = orig[right][makeCornerKey(right, back, color)];
      state[right][makeCornerKey(right, color, front)] = orig[back][makeCornerKey(back, color, right)];

      prev = triplet;
    }
  } else if (direction === Direction.ANTICLOCKWISE) {
    for (let index = 0; index < triplets.length; index++) {
      const [top, front, right] = triplets[index];
      const next = triplets[(index + 1) % 4];
      const left = next[1];

      // right edge of center face comes from front edge
      state[color][right] = orig[color][front];
      // reciprocal edge on neighbor
      state[right][color] = orig[front][color];

      // Corner stickers around center face
      state[color][makeCornerKey(color, front, right)] = orig[color][makeCornerKey(color, left, front)];

      // Neighbor corner stickers
      state[front][makeCornerKey(front, right, color)] = orig[left][makeCornerKey(left, front, color)];
      state[right][makeCornerKey(right, color, front)] = orig[front][makeCornerKey(front, color, left)];
    }
  } else {
    throw new Error('Invalid direction');
  }
}

export class Cube {
  constructor(cubeState = null) {
    if (cubeState) {
      this.cube = cubeState;
    } else {
      // Create solved cube state
      this.cube = {};
      for (const color of ['W', 'O', 'B', 'R', 'G', 'Y']) {
        this.cube[color] = {};
        const tps = getClockwiseTripletsForFace(color);
        for (const [t, f, r] of tps) {
          this.cube[color][f] = color; // edge
        }
        for (const [t, f, r] of tps) {
          this.cube[color][makeCornerKey(color, f, r)] = color; // corner
        }
      }
    }
    this.moves = [];
    this.messages = [];
  }

  get_corner_colors(top, front, right) {
    const topC = this.cube[top][makeCornerKey(top, front, right)];
    const frontC = this.cube[front][makeCornerKey(front, right, top)];
    const rightC = this.cube[right][makeCornerKey(right, top, front)];
    return [topC, frontC, rightC];
  }

  rotate(color, dir = Direction.CLOCKWISE) {
    this.moves.push([color, dir]);
    rotate(this.cube, color, dir);
  }

  undo() {
    const last = this.moves[this.moves.length - 1];
    if (!last) return;
    const [face, dir] = last;
    const opp = dir === Direction.CLOCKWISE ? Direction.ANTICLOCKWISE : Direction.CLOCKWISE;
    this.rotate(face, opp);
    this.moves.pop();
    this.moves.pop();
  }

  get_face_matrix(color, topColor) {
    if (OPPOSITES[topColor] === color) throw new Error('Invalid Front and Top Colors');
    const matrix = [ [null, null, null], [null, null, null], [null, null, null] ];
    const tps = getClockwiseTripletsForFace(color);
    for (const [t, f, r] of tps) {
      if (f === topColor) {
        matrix[0][0] = this.cube[color][makeCornerKey(color, f, r)];
        matrix[1][0] = this.cube[color][r];
        matrix[0][1] = this.cube[color][f];
      }
      if (r === topColor) {
        matrix[0][2] = this.cube[color][makeCornerKey(color, f, r)];
        matrix[1][2] = this.cube[color][f];
      }
      if (f === OPPOSITES[topColor]) {
        matrix[2][1] = this.cube[color][f];
        matrix[2][2] = this.cube[color][makeCornerKey(color, f, r)];
      }
      if (r === OPPOSITES[topColor]) {
        matrix[2][0] = this.cube[color][makeCornerKey(color, f, r)];
      }
    }
    matrix[1][1] = color;
    return matrix;
  }
}

export class Solver {
  constructor(cube) { this.cube = cube; }

  make_cross(bottom) {
    console.log("Making first layer Cross");
    const top = OPPOSITES[bottom];
    const topTriplets = getClockwiseTripletsForFace(top);
    let correctlyPlaced = 0;

    // check top layer
    for (const [t, f, r] of topTriplets) {
      if (this.cube.cube[top][f] === bottom || this.cube.cube[f][top] === bottom) {
        correctlyPlaced += 1;
      }
    }

    // check middle layer
    let unfound = 0;
    while (true) {
      if (correctlyPlaced === 4) break;
      for (const [t, f, r] of topTriplets) {
        if (this.cube.cube[f][r] === bottom) {
          while (this.cube.cube[top][r] === bottom || this.cube.cube[r][top] === bottom) {
            this.cube.rotate(top, Direction.CLOCKWISE);
          }
          this.cube.rotate(r, Direction.CLOCKWISE);
          correctlyPlaced += 1;
          unfound = 0;
        } else if (this.cube.cube[r][f] === bottom) {
          while (this.cube.cube[top][f] === bottom || this.cube.cube[f][top] === bottom) {
            this.cube.rotate(top, Direction.CLOCKWISE);
          }
          this.cube.rotate(f, Direction.ANTICLOCKWISE);
          correctlyPlaced += 1;
          unfound = 0;
        } else {
          unfound += 1;
        }
      }
      if (unfound >= 4) break;
    }

    // bottom layer
    unfound = 0;
    while (true) {
      if (correctlyPlaced === 4) break;
      for (const [t, f, r] of topTriplets) {
        if (this.cube.cube[f][bottom] === bottom || this.cube.cube[bottom][f] === bottom) {
          while (this.cube.cube[top][f] === bottom || this.cube.cube[f][top] === bottom) {
            this.cube.rotate(top, Direction.CLOCKWISE);
          }
          this.cube.rotate(f, Direction.CLOCKWISE);
          this.cube.rotate(f, Direction.CLOCKWISE);
          correctlyPlaced += 1;
          unfound = 0;
        } else {
          unfound += 1;
        }
      }
      if (unfound >= 4) break;
    }

    // flip top edges if required
    unfound = 0;
    while (true) {
      for (const [t, f, r] of topTriplets) {
        if (this.cube.cube[r][top] === bottom) {
          this.cube.rotate(r, Direction.ANTICLOCKWISE);
          this.cube.rotate(top, Direction.CLOCKWISE);
          this.cube.rotate(f, Direction.ANTICLOCKWISE);
          unfound = 0;
        } else {
          unfound += 1;
        }
      }
      if (unfound >= 4) break;
    }

    // Complete bottom color cross
    for (const [t, f, r] of topTriplets) {
      while (!(this.cube.cube[f][top] === f && this.cube.cube[top][f] === bottom)) {
        this.cube.rotate(top, Direction.CLOCKWISE);
      }
      this.cube.rotate(f, Direction.CLOCKWISE);
      this.cube.rotate(f, Direction.CLOCKWISE);
    }
  }

  solve_first_layer(color) {
    console.log("solving first layer", color);
    const cubeJson = JSON.stringify(this.cube.cube, null, 2);
    console.log(cubeJson);

    this.make_cross(color);
    const top = color;
    const bottom = OPPOSITES[top];
    const topTriplets = getClockwiseTripletsForFace(top);

    for (const triplet of topTriplets) {
      const [t, f, r] = triplet;
      const [ct, cf, cr] = this.cube.get_corner_colors(t, f, r);
      if (ct === top && cf === f && cr === r) continue;

      const required = [t, f, r];
      // check if required colors are on some corner on top layer
      for (const other of topTriplets) {
        const [ot, of, orr] = other;
        const colors = this.cube.get_corner_colors(ot, of, orr);
        const setEq = (a,b)=>a.length===b.length && a.every(x=>b.includes(x));
        if (setEq(colors, required)) {
          this.cube.rotate(orr, Direction.ANTICLOCKWISE);
          this.cube.rotate(bottom, Direction.ANTICLOCKWISE);
          this.cube.rotate(orr, Direction.CLOCKWISE);
          break;
        }
      }

      let isCorrectCorner = false;
      while (!isCorrectCorner) {
        const brColors = this.cube.get_corner_colors(f, bottom, r);
        const setEq = (a,b)=>a.length===b.length && a.every(x=>b.includes(x));
        if (setEq(brColors, required)) {
          isCorrectCorner = true;
          break;
        }
        this.cube.rotate(bottom, Direction.CLOCKWISE);
      }

      if (this.cube.cube[bottom][makeCornerKey(bottom, r, f)] === top) {
        this.cube.rotate(f, Direction.CLOCKWISE);
        this.cube.rotate(bottom, Direction.ANTICLOCKWISE);
        this.cube.rotate(f, Direction.ANTICLOCKWISE);
        this.cube.rotate(bottom, Direction.CLOCKWISE);
        this.cube.rotate(bottom, Direction.CLOCKWISE);
      }

      if (this.cube.cube[r][makeCornerKey(r, f, bottom)] === top) {
        this.cube.rotate(bottom, Direction.CLOCKWISE);
        this.cube.rotate(f, Direction.CLOCKWISE);
        this.cube.rotate(bottom, Direction.ANTICLOCKWISE);
        this.cube.rotate(f, Direction.ANTICLOCKWISE);
      } else if (this.cube.cube[f][makeCornerKey(f, bottom, r)] === top) {
        this.cube.rotate(bottom, Direction.ANTICLOCKWISE);
        this.cube.rotate(r, Direction.ANTICLOCKWISE);
        this.cube.rotate(bottom, Direction.CLOCKWISE);
        this.cube.rotate(r, Direction.CLOCKWISE);
      } else {
        throw new Error(`Unexpected position of top color ${t},${f},${r}`);
      }
    }

    // verify first layer is completed
    for (const triplet of topTriplets) {
        const [t, f, r] = triplet;
        if (this.cube.cube[f][t] != f || this.cube.cube[t][f] != t)
          throw new Error(`Invalid First Layer. Edge ${t},${f} is not correctly placed`);
        if (this.cube.cube[f][makeCornerKey(f, r, t)] != f || this.cube.cube[t][makeCornerKey(t, f, r)] != t || this.cube.cube[r][makeCornerKey(r, t, f)] != r)
          throw new Error(`Invalid First Layer. Corner ${t},${f},${r} is not correctly oriented`);
    }
            
  }

  solve_second_layer(top) {
    console.log("solving second layer", top);
    const cubeJson = JSON.stringify(this.cube.cube, null, 2);
    console.log(cubeJson);

    const bottom = OPPOSITES[top];
    const topTriplets = getClockwiseTripletsForFace(top);
    let iteration = 0;
    while (true) {
      iteration += 1
      if (iteration > 8)
          throw new Error("Error in Layer 2, iterations exceeded");
      
      for (const triplet of topTriplets) {
        const [t, f, r] = triplet;
        const l = OPPOSITES[r];
        const back = OPPOSITES[f];
        let rotations_needed = 0
        let found = false;
        for (const neighbour of [f, r, back, l]) {
          if (this.cube.cube[neighbour][top] == f && this.cube.cube[top][neighbour] != top) {
            found = true;
            break;
          }
          rotations_needed += 1;
        }
        
        if (rotations_needed == 4)
            rotations_needed = 0;

        while (rotations_needed > 0) {
          this.cube.rotate(top, Direction.CLOCKWISE);
          rotations_needed -= 1;
        }
        
        let move = null; // 'left' | 'right'
        if (found) {
          if (this.cube.cube[top][f] === l) move = 'left';
          else if (this.cube.cube[top][f] === r) move = 'right';
          else throw new Error(`Unexpected position of top edge ${t},${f},${r}`);
        } else {
          const isLeftCorrect = (this.cube.cube[f][l] === f && this.cube.cube[l][f] === l);
          const leftHasTop = (this.cube.cube[f][l] === top || this.cube.cube[l][f] === top);
          const isRightCorrect = (this.cube.cube[f][r] === f && this.cube.cube[r][f] === r);
          const rightHasTop = (this.cube.cube[f][r] === top || this.cube.cube[r][f] === top);
          if (!isLeftCorrect && !leftHasTop) move = 'left';
          else if (!isRightCorrect && !rightHasTop) move = 'right';
          else continue;
          for (let i = 0; i < 4; i++) {
            if (this.cube.cube[f][top] === top || this.cube.cube[top][f] === top) break;
            this.cube.rotate(top, Direction.CLOCKWISE);
          }
        }
        if (move === 'left') {
          this.cube.rotate(top, Direction.ANTICLOCKWISE);
          this.cube.rotate(l, Direction.ANTICLOCKWISE);
          this.cube.rotate(top, Direction.CLOCKWISE);
          this.cube.rotate(l, Direction.CLOCKWISE);
          this.cube.rotate(top, Direction.CLOCKWISE);
          this.cube.rotate(f, Direction.CLOCKWISE);
          this.cube.rotate(top, Direction.ANTICLOCKWISE);
          this.cube.rotate(f, Direction.ANTICLOCKWISE);
        } else if (move === 'right') {
          this.cube.rotate(top, Direction.CLOCKWISE);
          this.cube.rotate(r, Direction.CLOCKWISE);
          this.cube.rotate(top, Direction.ANTICLOCKWISE);
          this.cube.rotate(r, Direction.ANTICLOCKWISE);
          this.cube.rotate(top, Direction.ANTICLOCKWISE);
          this.cube.rotate(f, Direction.ANTICLOCKWISE);
          this.cube.rotate(top, Direction.CLOCKWISE);
          this.cube.rotate(f, Direction.CLOCKWISE);
        } else {
          continue;
        }
      }
      let correct = 0;
      for (const trip of topTriplets) {
        const [t, f, r] = trip;
        const l = OPPOSITES[r];
        if (this.cube.cube[f][l] === f && this.cube.cube[f][r] === f) correct += 1;
      }
      if (correct === 4) break;
    }
  }

  make_third_layer_cross(top) {
    console.log("solving third layer cross ", top);
    const cubeJson = JSON.stringify(this.cube.cube, null, 2);
    console.log(cubeJson);

    const topTriplets = getClockwiseTripletsForFace(top);
    let checkCross = false;
    while (!checkCross) {
      let lTriplet = null, lineTriplet = null;
      for (const triplet of topTriplets) {
        const [t, f, r] = triplet;
        const matrix = this.cube.get_face_matrix(top, OPPOSITES[f]);
        const c = top;
        checkCross = (matrix[1][0] === c && matrix[1][1] === c && matrix[1][2] === c && matrix[0][1] === c && matrix[2][1] === c);
        if (checkCross) break;
        const checkL = (matrix[0][1] === c && matrix[1][1] === c && matrix[1][0] === c);
        const checkLine = (matrix[1][0] === c && matrix[1][1] === c && matrix[1][2] === c);
        if (checkL) lTriplet = triplet; else if (checkLine) lineTriplet = triplet;
      }
      if (checkCross) break;
      let rotationTriplet = lTriplet || lineTriplet || topTriplets[0];
      const [t, f, r] = rotationTriplet;
      this.cube.rotate(f, Direction.CLOCKWISE);
      this.cube.rotate(top, Direction.CLOCKWISE);
      this.cube.rotate(r, Direction.CLOCKWISE);
      this.cube.rotate(top, Direction.ANTICLOCKWISE);
      this.cube.rotate(r, Direction.ANTICLOCKWISE);
      this.cube.rotate(f, Direction.ANTICLOCKWISE);
    }
  }

  position_third_layer_corners(top) {
    console.log("positioning third layer corners ", top);
    const cubeJson = JSON.stringify(this.cube.cube, null, 2);
    console.log(cubeJson);

    const topTriplets = getClockwiseTripletsForFace(top);
    while (true) {
      const matrix0 = this.cube.get_face_matrix(top, topTriplets[0][1]);
      let cornerCount = 0;
      if (matrix0[0][0] === top) cornerCount += 1;
      if (matrix0[2][0] === top) cornerCount += 1;
      if (matrix0[0][2] === top) cornerCount += 1;
      if (matrix0[2][2] === top) cornerCount += 1;
      if (cornerCount === 4) return;
      let rotationTriplet = null;
      for (const triplet of topTriplets) {
        const [t, f, r] = triplet; const l = OPPOSITES[r];
        const matrix = this.cube.get_face_matrix(top, OPPOSITES[f]);
        if (cornerCount === 0) { if (this.cube.cube[l][makeCornerKey(l, f, top)] === top) { rotationTriplet = triplet; break; } }
        if (cornerCount === 1) { if (this.cube.cube[top][makeCornerKey(top, l, f)] === top) { rotationTriplet = triplet; break; } }
        if (cornerCount === 2) { if (this.cube.cube[f][makeCornerKey(f, top, l)] === top) { rotationTriplet = triplet; break; } }
        if (cornerCount === 3) { throw new Error('Did not expect 3 corners to be fixed'); }
      }
      const [t, f, r] = rotationTriplet || topTriplets[0];
      this.cube.rotate(r, Direction.CLOCKWISE);
      this.cube.rotate(top, Direction.CLOCKWISE);
      this.cube.rotate(r, Direction.ANTICLOCKWISE);
      this.cube.rotate(top, Direction.CLOCKWISE);
      this.cube.rotate(r, Direction.CLOCKWISE);
      this.cube.rotate(top, Direction.CLOCKWISE);
      this.cube.rotate(top, Direction.CLOCKWISE);
      this.cube.rotate(r, Direction.ANTICLOCKWISE);
    }
  }

  orient_third_layer_corners(top) {
    console.log("Orienting third layer corners ", top);
    const cubeJson = JSON.stringify(this.cube.cube, null, 2);
    console.log(cubeJson);

    const topTriplets = getClockwiseTripletsForFace(top);
    while (true) {
      const correct = new Map();
      let correctCount = 0;
      for (let i = 0; i < 4; i++) {
        for (const triplet of topTriplets) {
          const [t, f, r] = triplet;
          const [ct, cf, cr] = this.cube.get_corner_colors(t, f, r);
          const ok = (ct === top && cf === f && cr === r);
          correct.set(triplet, ok);
        }
        correctCount = [...correct.values()].filter(Boolean).length;
        if (correctCount === 4) return;
        if (correctCount === 2) break;
        this.cube.rotate(top, Direction.CLOCKWISE);
      }
      if (correctCount !== 2) throw new Error(`Did not expect ${correctCount} correct corners`);
      for (let index = 0; index < topTriplets.length; index++) {
        const rightCorner = topTriplets[index];
        const leftCorner = topTriplets[(index + 1) % 4];
        const backLeft = topTriplets[(index + 2) % 4];
        const backRight = topTriplets[(index + 3) % 4];
        const ok = (trip) => correct.get(trip) === true;
        let shouldRotate = false;
        if (!ok(leftCorner) && !ok(rightCorner) && ok(backLeft) && ok(backRight)) shouldRotate = true;
        else if (ok(leftCorner) && ok(backRight) && !ok(rightCorner) && !ok(backLeft)) shouldRotate = true;
        else if (ok(rightCorner) && ok(backLeft) && !ok(leftCorner) && !ok(backRight)) shouldRotate = true;
        else continue;
        if (shouldRotate) {
          const [t, f, r] = rightCorner;
          this.cube.rotate(r, Direction.ANTICLOCKWISE);
          this.cube.rotate(f, Direction.CLOCKWISE);
          this.cube.rotate(r, Direction.ANTICLOCKWISE);
          this.cube.rotate(OPPOSITES[f], Direction.CLOCKWISE);
          this.cube.rotate(OPPOSITES[f], Direction.CLOCKWISE);
          this.cube.rotate(r, Direction.CLOCKWISE);
          this.cube.rotate(f, Direction.ANTICLOCKWISE);
          this.cube.rotate(r, Direction.ANTICLOCKWISE);
          this.cube.rotate(OPPOSITES[f], Direction.CLOCKWISE);
          this.cube.rotate(OPPOSITES[f], Direction.CLOCKWISE);
          this.cube.rotate(r, Direction.CLOCKWISE);
          this.cube.rotate(r, Direction.CLOCKWISE);
          this.cube.rotate(top, Direction.ANTICLOCKWISE);
          break;
        }
      }
    }
  }

  fix_third_layer_edges(top) {
    console.log("Fixing Edges of third layer", top);
    const cubeJson = JSON.stringify(this.cube.cube, null, 2);
    console.log(cubeJson);

    const topTriplets = getClockwiseTripletsForFace(top);
    while (true) {
      let correctCount = 0;
      let rotationTriplet = null;
      for (const triplet of topTriplets) {
        const [t, f, r] = triplet; const l = OPPOSITES[r]; const back = OPPOSITES[f];
        if (this.cube.cube[f][top] === f) { correctCount += 1; continue; }
        if (this.cube.cube[back][top] !== back) continue;
        rotationTriplet = triplet;
      }
      if (correctCount === 4) return;
      if (!rotationTriplet) rotationTriplet = topTriplets[0];
      const [t, f, r] = rotationTriplet; const l = OPPOSITES[r];
      this.cube.rotate(f, Direction.CLOCKWISE);
      this.cube.rotate(f, Direction.CLOCKWISE);
      this.cube.rotate(top, Direction.CLOCKWISE);
      this.cube.rotate(l, Direction.CLOCKWISE);
      this.cube.rotate(r, Direction.ANTICLOCKWISE);
      this.cube.rotate(f, Direction.CLOCKWISE);
      this.cube.rotate(f, Direction.CLOCKWISE);
      this.cube.rotate(l, Direction.ANTICLOCKWISE);
      this.cube.rotate(r, Direction.CLOCKWISE);
      this.cube.rotate(top, Direction.CLOCKWISE);
      this.cube.rotate(f, Direction.CLOCKWISE);
      this.cube.rotate(f, Direction.CLOCKWISE);
    }
  }

  solve_cube(top) {
    const bottom = OPPOSITES[top];
    // Phase messages are indexed by the current move count so they display before the next move
    this.cube.messages.push({ index: this.cube.moves.length, text: `Solving first layer (${COLOR_NAMES[bottom] || bottom})` });
    this.solve_first_layer(bottom);
    this.cube.messages.push({ index: this.cube.moves.length, text: `Solving second layer` });
    this.solve_second_layer(top);
    this.cube.messages.push({ index: this.cube.moves.length, text: `Forming third layer cross (${COLOR_NAMES[top] || top})` });
    this.make_third_layer_cross(top);
    this.cube.messages.push({ index: this.cube.moves.length, text: `Positioning third layer corners` });
    this.position_third_layer_corners(top);
    this.cube.messages.push({ index: this.cube.moves.length, text: `Orienting third layer corners` });
    this.orient_third_layer_corners(top);
    this.cube.messages.push({ index: this.cube.moves.length, text: `Fixing third layer edges` });
    this.fix_third_layer_edges(top);
  }
}

// Public API: compute moves from current App state
export function solveFromState(appState, topFace = 'Y') {
  // Clone to avoid mutating the provided state
  const state = deepCloneState(appState);
  const cube = new Cube(state);
  const solver = new Solver(cube);
  solver.solve_cube(topFace);
  return { moves: cube.moves, messages: cube.messages }; // moves: Array<[face, dir]>, messages: Array<{index, text}>
}



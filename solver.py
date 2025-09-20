from cube import Cube, TRIPLETS, OPPPOSITES, Color, Direction, get_clockwise_triplets_for_color

class Solver:
    """
    Solves a rubix cube layer by layer.
    Solution based on official Rubix Cube website solution guide: https://www.rubiks.com/solution-guides
    pdf file: https://cdn.prod.website-files.com/65849828bf90a121b81dc3a5/65afea09c4f7a02afbb9d876_Rubiks_SolutionGuide_3x3-Original.pdf
    """

    def __init__(self, cube: Cube) -> None:
        self.cube = cube

    def make_cross(self, color: Color):
        # print("solving first layer cross")
        bottom = color
        top = OPPPOSITES[bottom]
        top_triplets = get_clockwise_triplets_for_color(top)

        correctly_placed = 0

        # check top layer
        # print("check top layer")
        for t, f, r in top_triplets:
            if self.cube.cube[top][f] == bottom or self.cube.cube[f][top] == bottom:
                correctly_placed += 1

        # check middle layer
        # print("check middle layer", correctly_placed)
        unfound = 0
        while True:
            if correctly_placed == 4:
                break

            for t, f, r in top_triplets:
                if self.cube.cube[f][r] == bottom:
                    # rotate top if color clash
                    while (self.cube.cube[top][r] == bottom or self.cube.cube[r][top] == bottom):
                        self.cube.rotate(top, Direction.CLOCKWISE)
                    self.cube.rotate(r, Direction.CLOCKWISE)
                    correctly_placed += 1
                    unfound = 0

                elif self.cube.cube[r][f] == bottom:
                    # rotate top if color clash
                    while (self.cube.cube[top][f] == bottom or self.cube.cube[f][top] == bottom):
                        self.cube.rotate(top, Direction.CLOCKWISE)
                    self.cube.rotate(f, Direction.ANTICLOCKWISE)
                    correctly_placed += 1
                    unfound = 0
                
                else:
                    unfound += 1
            
            if unfound >= 4:
                break

        # bottom layer
        # print("check bottom layer", correctly_placed)
        unfound = 0
        while True:
            if correctly_placed == 4:
                break
            
            for t, f, r in top_triplets:
                if self.cube.cube[f][bottom] == bottom or self.cube.cube[bottom][f] == bottom:
                    # rotate top if color clash
                    while (self.cube.cube[top][f] == bottom or self.cube.cube[f][top] == bottom):
                        self.cube.rotate(top, Direction.CLOCKWISE)
                    self.cube.rotate(f)
                    self.cube.rotate(f)
                    correctly_placed += 1
                    unfound = 0
                else:
                    unfound += 1

            if unfound >= 4:
                break

        # flip top edges if required
        # print("flip edge", correctly_placed)
        unfound = 0
        while True:
            for t, f, r in top_triplets:
                if self.cube.cube[r][top] == bottom:
                    self.cube.rotate(r, Direction.ANTICLOCKWISE)
                    self.cube.rotate(top, Direction.CLOCKWISE)
                    self.cube.rotate(f, Direction.ANTICLOCKWISE)
                    unfound = 0
                else:
                    unfound += 1
            
            if unfound >= 4:
                break

        # Complete BOTTOM color cross
        for t, f, r in top_triplets:
            # rotate top to match front color edge
            while (not (self.cube.cube[f][top] == f and self.cube.cube[top][f] == bottom)):
                self.cube.rotate(top, Direction.CLOCKWISE)
            
            self.cube.rotate(f, Direction.CLOCKWISE)
            self.cube.rotate(f, Direction.CLOCKWISE)



    def solve_first_layer(self, color: Color):

        # print(f'\n Solving First Layer \n')
        
        # first make a cross
        self.make_cross(color)

        # solve corners
        top = color
        bottom = OPPPOSITES[top]

        top_triplets = get_clockwise_triplets_for_color(top)

        # Solve each corner (defined by triplet)
        for triplet in top_triplets:
            t, f, r = triplet

            # print(f'\n Fixing Corner {t.name, f.name, r.name} \n')

            # top right corner colors
            fr_corner_top, fr_corner_front, fr_corner_right = self.cube.get_corner_colors(t, f, r)

            # Check If top right corner already in correct place and orientation
            if fr_corner_top == top and fr_corner_front == f and fr_corner_right == r:
                continue
            
            # check if required_colors is on some corner on top layer
            required_colors = (t, f, r)
            for other_triplet in top_triplets:
                other_t, other_f, other_r = other_triplet
                other_corner_colors = self.cube.get_corner_colors(other_t, other_f, other_r)
                
                # if found the required_colors on this triplet, bring it to bottom layer
                if set(other_corner_colors) == set(required_colors):
                    self.cube.rotate(other_r, Direction.ANTICLOCKWISE)
                    self.cube.rotate(bottom, Direction.ANTICLOCKWISE)
                    self.cube.rotate(other_r, Direction.CLOCKWISE)
                    # print(f"Moved top corner to bottom layer {t.name, f.name, r.name}")

                    break
            
            # print('Rotating bottom')
            is_correct_corner = False
            while (not is_correct_corner):
                # bottom right corner colors
                br_corner_colors = self.cube.get_corner_colors(f, bottom, r)

                if set(br_corner_colors) == set(required_colors):
                    is_correct_corner = True
                    break
                self.cube.rotate(bottom, Direction.CLOCKWISE)

            # print('Flipping corner in bottom')
            # if top color is on bottom, face, bring it to any side face
            if self.cube.cube[bottom][(r, f)] == top:
                self.cube.rotate(f, Direction.CLOCKWISE)
                self.cube.rotate(bottom, Direction.ANTICLOCKWISE)
                self.cube.rotate(f, Direction.ANTICLOCKWISE)
                self.cube.rotate(bottom, Direction.CLOCKWISE)
                self.cube.rotate(bottom, Direction.CLOCKWISE)

            # print('Placing corner in position')
            # if top color is on left bottom of right face
            if self.cube.cube[r][(f, bottom)] == top:
                self.cube.rotate(bottom, Direction.CLOCKWISE)
                self.cube.rotate(f, Direction.CLOCKWISE)
                self.cube.rotate(bottom, Direction.ANTICLOCKWISE)
                self.cube.rotate(f, Direction.ANTICLOCKWISE)

            # if top color is on right bottom of front face
            elif self.cube.cube[f][(bottom, r)] == top:
                self.cube.rotate(bottom, Direction.ANTICLOCKWISE)
                self.cube.rotate(r, Direction.ANTICLOCKWISE)
                self.cube.rotate(bottom, Direction.CLOCKWISE)
                self.cube.rotate(r, Direction.CLOCKWISE)

            else:
                raise Exception(f"Unexpected position of top color {t.name, f.name, r.name}")
            
            # print(f'\n Fixed Corner {t.name, f.name, r.name} \n')
            # self.cube.display_cube()
        
        # verify first layer is completed
        for triplet in top_triplets:
            t, f, r = triplet
            if self.cube.cube[f][t] != f or self.cube.cube[t][f] != t:
                raise Exception(f"Invalid First Layer. Edge {t.name, f.name} is not correctly placed")
            if self.cube.cube[f][(r,t)] != f or self.cube.cube[t][(f,r)] != t or self.cube.cube[r][(t,f)] != r:
                raise Exception(f"Invalid First Layer. Corner {t.name, f.name, r.name} is not correctly oriented")
                


    def solve_second_layer(self, top: Color):
        bottom = OPPPOSITES[top]

        # print(f'\n Solving Second Layer\n')

        top_triplets = get_clockwise_triplets_for_color(top)

        iteration = 0
        while True:
            iteration += 1
            if iteration > 8:
                raise Exception("Error in Layer 2, iterations exceeded")

            for triplet in top_triplets:
                t, f, r = triplet
                l = OPPPOSITES[r]
                back = OPPPOSITES[l]
                
                # find edge piece to swap on top layer
                rotations_needed = 0
                found = False
                for neighbour in [f, r, back, l]:
                    if self.cube.cube[neighbour][top] == f and self.cube.cube[top][neighbour] != top:
                        found = True
                        break
                    rotations_needed += 1
                
                if rotations_needed == 4:
                    rotations_needed = 0

                while rotations_needed > 0:
                    self.cube.rotate(top, Direction.CLOCKWISE)
                    rotations_needed -= 1

                # print("Solving for", t.name, f.name, r.name, found)

                move = None
                if found:
                    # print(f"\nFound correct piece to swap: {t.name, f.name, r.name}")
                    if self.cube.cube[top][f] == l:
                        move="left"
                    elif self.cube.cube[top][f] == r:
                        move = "right"
                    else:
                        raise Exception(f"Unexpected position of top edge {t.name, f.name, r.name}")
                else:
                    # if correct piece to swap not found
                    
                    is_left_correct = (self.cube.cube[f][l] == f and self.cube.cube[l][f] == l)
                    left_has_top_color = (self.cube.cube[f][l] == top or self.cube.cube[l][f] == top)

                    is_right_correct = (self.cube.cube[f][r] == f and self.cube.cube[r][f] == r)
                    right_has_top_color = (self.cube.cube[f][r] == top or self.cube.cube[r][f] == top)

                    if (not is_left_correct) and (not left_has_top_color):
                        move = "left"
                    elif (not is_right_correct) and (not right_has_top_color):
                        move = "right"
                    else:
                        # if both side edge pieces have a top color, skip and go to next face
                        continue

                    # rotate top such that top edge has a top color, that we will replace
                    for i in range(4):
                        if self.cube.cube[f][top] == top or self.cube.cube[top][f] == top:
                            break
                        self.cube.rotate(top, Direction.CLOCKWISE)

                if move=="left":
                    # print(f"\nFound {found}: Moving top edge to Left: {t.name, f.name, r.name}")
                    # move top piece to left
                    self.cube.rotate(top, Direction.ANTICLOCKWISE)
                    self.cube.rotate(l, Direction.ANTICLOCKWISE)
                    self.cube.rotate(top, Direction.CLOCKWISE)
                    self.cube.rotate(l, Direction.CLOCKWISE)
                    self.cube.rotate(top, Direction.CLOCKWISE)
                    self.cube.rotate(f, Direction.CLOCKWISE)
                    self.cube.rotate(top, Direction.ANTICLOCKWISE)
                    self.cube.rotate(f, Direction.ANTICLOCKWISE)
                
                elif move=="right":
                    # print(f"\nFound {found}: Moving top edge to Right: {t.name, f.name, r.name}")
                    # move top piece to right
                    self.cube.rotate(top, Direction.CLOCKWISE)
                    self.cube.rotate(r, Direction.CLOCKWISE)
                    self.cube.rotate(top, Direction.ANTICLOCKWISE)
                    self.cube.rotate(r, Direction.ANTICLOCKWISE)
                    self.cube.rotate(top, Direction.ANTICLOCKWISE)
                    self.cube.rotate(f, Direction.ANTICLOCKWISE)
                    self.cube.rotate(top, Direction.CLOCKWISE)
                    self.cube.rotate(f, Direction.CLOCKWISE)
                    
                else:
                    continue

                # # print(f"{t.name, f.name, r.name} Completed {move} move")
                # self.cube.display_cube()

            # if all middle colors fixed, stop
            correct = 0
            for triplet in top_triplets:
                t, f, r = triplet
                l = OPPPOSITES[r]
                if self.cube.cube[f][l] == f and self.cube.cube[f][r] == f:
                    correct += 1

            if correct == 4:
                break
        
        if correct != 4:
            raise Exception("Second Layer not solved")
        


    def make_third_layer_cross(self, top: Color):

        # print("\nWorking on Third Layer Cross")

        top_triplets = get_clockwise_triplets_for_color(top)
        check_cross = False
        iteration = 0
        while not check_cross:
            iteration += 1
            l_triplet = None
            line_triplet = None
            for triplet in top_triplets:
                t, f, r = triplet
                matrix = self.cube.get_face_matrix(top, OPPPOSITES[f])
                top_color = top.value
                check_cross = (matrix[1][0] == top_color and matrix[1][1]==top_color and matrix[1][2] == top_color and matrix[0][1] == top_color and matrix[2][1] == top_color)
                if check_cross:
                    break

                check_l = (matrix[0][1] == top_color and matrix[1][1] == top_color and matrix[1][0] == top_color)
                check_line = (matrix[1][0] == top_color and matrix[1][1]==top_color and matrix[1][2] == top_color)
                if check_l:
                    l_triplet = (t, f, r)
                elif check_line:
                    line_triplet = (t, f, r)
                    
            if check_cross:
                break

            if l_triplet is not None:
                # if L (mirror) found, rotate around that triplet
                # print(f"\nIteration {iteration}: Found L (mirror) - Rotating around {l_triplet[1].name}")
                rotation_triplet = l_triplet
            elif line_triplet is not None:
                # if line found, rotate around that triplet
                # print(f"Iteration {iteration}: Found Line (mirror) - Rotating around {line_triplet[1].name}")
                rotation_triplet = line_triplet
            else:
                # if neither found, rotate around any triplet
                rotation_triplet = top_triplets[0]
                # print(f"Iteration {iteration}: Found Dot (mirror) - Rotating around {rotation_triplet[1].name}")
                

            t, f, r = rotation_triplet
            # rotate
            self.cube.rotate(f, Direction.CLOCKWISE)
            self.cube.rotate(top, Direction.CLOCKWISE)
            self.cube.rotate(r, Direction.CLOCKWISE)
            self.cube.rotate(top, Direction.ANTICLOCKWISE)
            self.cube.rotate(r, Direction.ANTICLOCKWISE)
            self.cube.rotate(f, Direction.ANTICLOCKWISE)



    def position_third_layer_corners(self, top: Color):

        top_triplets = get_clockwise_triplets_for_color(top)

        # print("\nWorking on Third Layer Cross")

        iteration = 0
        while True:
            iteration += 1
            matrix = self.cube.get_face_matrix(top, top_triplets[0][1])
            
            corner_count = 0
            if matrix[0][0] == top.value:
                corner_count += 1
            if matrix[2][0] == top.value:
                corner_count += 1
            if matrix[0][2] == top.value:
                corner_count += 1
            if matrix[2][2] == top.value:
                corner_count += 1

            if corner_count == 4:
                # corners already fixed
                return
            
            for triplet in top_triplets:
                t, f, r = triplet
                l = OPPPOSITES[r]
                matrix = self.cube.get_face_matrix(top, OPPPOSITES[f])
                
                # check no corner
                if corner_count == 0:
                    if self.cube.cube[l][(f, top)] == top:
                        rotation_triplet = triplet
                        break
                
                # check single corner
                if corner_count == 1:
                    if self.cube.cube[top][(l, f)] == top:
                        rotation_triplet = triplet
                        break
                
                if corner_count == 2:
                    if self.cube.cube[f][(top, l)] == top:
                        rotation_triplet = triplet
                        break

                if corner_count == 3:
                    # rotation_triplet = triplet
                    # break
                    raise Exception("Did not expect 3 corners to be fixed")
            
            t, f, r = rotation_triplet
            # rotate
            self.cube.rotate(r, Direction.CLOCKWISE)
            self.cube.rotate(top, Direction.CLOCKWISE)
            self.cube.rotate(r, Direction.ANTICLOCKWISE)
            self.cube.rotate(top, Direction.CLOCKWISE)
            self.cube.rotate(r, Direction.CLOCKWISE)
            self.cube.rotate(top, Direction.CLOCKWISE)
            self.cube.rotate(top, Direction.CLOCKWISE)
            self.cube.rotate(r, Direction.ANTICLOCKWISE)

            # print(f"\nIteration {iteration}: Corners: {corner_count}, Rotating {t.name, f.name, r.name}")
            # print()
            # self.cube.display_cube(Color.YELLOW)



    def orient_third_layer_corners(self, top: Color):

        # print("\n Orienting Third Layer Corners \n")
        top_triplets = get_clockwise_triplets_for_color(top)

        iteration = 0
        while True:
            iteration += 1
            correct = dict()
            for i in range(4):
                for triplet in top_triplets:
                    t, f, r = triplet
                    corner_top, corner_front, corner_right = self.cube.get_corner_colors(t, f, r)
                    if corner_top == top and corner_front == f and corner_right == r:
                        correct[triplet] = True
                    else:
                        correct[triplet] = False

                correct_count = sum([1 for triplet in top_triplets if correct[triplet]])
                if correct_count == 4:
                    return
                
                if correct_count == 2:
                    break
                
                self.cube.rotate(top, Direction.CLOCKWISE)

            
            if correct_count != 2:
                raise Exception(f"\nDid not expect {correct_count} correct corners")

            for index, triplet in enumerate(top_triplets):
                right_corner = triplet
                left_corner = top_triplets[(index+1) % 4]
                back_left_corner = top_triplets[(index+2) % 4]
                back_right_corner = top_triplets[(index+3) % 4]

                should_rotate = False
                if (not correct[left_corner]) and (not correct[right_corner]) and correct[back_left_corner] and correct[back_right_corner]:
                    # rotate
                    should_rotate = True

                elif (correct[left_corner] and correct[back_right_corner]) and (not correct[right_corner]) and (not correct[back_left_corner]):
                    should_rotate = True

                elif (correct[right_corner] and correct[back_left_corner]) and (not correct[left_corner]) and (not correct[back_right_corner]):
                    should_rotate = True
                else:
                    continue

                if should_rotate:
                    
                    self.cube.rotate(r, Direction.ANTICLOCKWISE)
                    self.cube.rotate(f, Direction.CLOCKWISE)
                    self.cube.rotate(r, Direction.ANTICLOCKWISE)
                    self.cube.rotate(OPPPOSITES[f], Direction.CLOCKWISE)
                    self.cube.rotate(OPPPOSITES[f], Direction.CLOCKWISE)

                    self.cube.rotate(r, Direction.CLOCKWISE)
                    self.cube.rotate(f, Direction.ANTICLOCKWISE)
                    self.cube.rotate(r, Direction.ANTICLOCKWISE)
                    self.cube.rotate(OPPPOSITES[f], Direction.CLOCKWISE)
                    self.cube.rotate(OPPPOSITES[f], Direction.CLOCKWISE)

                    self.cube.rotate(r, Direction.CLOCKWISE)
                    self.cube.rotate(r, Direction.CLOCKWISE)
                    self.cube.rotate(top, Direction.ANTICLOCKWISE)

                    # print(f"\nIteration {iteration}: Rotating {triplet}")
                    # self.cube.display_cube(Color.YELLOW)

                    break


    def fix_third_layer_edges(self, top: Color):

        top_triplets = get_clockwise_triplets_for_color(top)

        iteration = 0
        while True:
            iteration += 1

            correct_count = 0
            rotation_triplet = None

            # find the front face to fix the edges
            for triplet in top_triplets:
                t, f, r = triplet
                l = OPPPOSITES[r]
                back = OPPPOSITES[f]

                if self.cube.cube[f][top] == f:
                    correct_count += 1
                    continue

                # if back face is not solved, try another face
                if self.cube.cube[back][top] != back:
                    continue
                
                # print(f"Found Triplet {f.name}")
                rotation_triplet = triplet

            # if all 4 edges are correct, it is solved. Return.
            if correct_count == 4:
                return
            
            # Found no face, whose back is correct, just choose the first face.
            if not rotation_triplet:
                rotation_triplet = top_triplets[0]

            t, f, r = rotation_triplet
            l = OPPPOSITES[r]
            back = OPPPOSITES[f]

            # this cycles the edge colors clockwise except back face: f->l->r->f
            self.cube.rotate(f, Direction.CLOCKWISE)
            self.cube.rotate(f, Direction.CLOCKWISE)
            self.cube.rotate(top, Direction.CLOCKWISE)
            self.cube.rotate(l, Direction.CLOCKWISE)
            self.cube.rotate(r, Direction.ANTICLOCKWISE)
            self.cube.rotate(f, Direction.CLOCKWISE)
            self.cube.rotate(f, Direction.CLOCKWISE)
            self.cube.rotate(l, Direction.ANTICLOCKWISE)
            self.cube.rotate(r, Direction.CLOCKWISE)
            self.cube.rotate(top, Direction.CLOCKWISE)
            self.cube.rotate(f, Direction.CLOCKWISE)
            self.cube.rotate(f, Direction.CLOCKWISE)

            # print(f"\n Iteration {iteration}: Rotating Around {t.name, f.name, r.name}")
            # self.cube.display_cube(Color.YELLOW)

            
    def solve_cube(self, top):
        bottom = OPPPOSITES[top]

        self.solve_first_layer(bottom)
        print("\n After First Layer\n")
        cube.display_cube(top)

        self.solve_second_layer(top)
        print("\n After Second Layer\n")
        cube.display_cube(top)

        self.make_third_layer_cross(top)
        print("\n After Third Layer Cross\n")
        cube.display_cube(top)

        self.position_third_layer_corners(top)
        print("\n After Third Layer Corners Position\n")
        cube.display_cube(top)

        self.orient_third_layer_corners(top)
        print("\n After Third Layer Corners Orientation\n")
        cube.display_cube(top)

        self.fix_third_layer_edges(top)


def save_cube(cube, filename):
    import json

    cube_dict = dict()
    for color in cube.cube:
        cube_dict[color.name[0]] = dict()
        for key, value in cube.cube[color].items():
            if isinstance(key, tuple):
                cube_dict[color.name[0]][key[0].name[0] + key[1].name[0]] = value.name[0]
            else:
                cube_dict[color.name[0]][key.name[0]] = value.name[0]
    with open(filename, "w") as f:
        json.dump(cube_dict, f)


def moves_to_string(moves):
        move_map = {
            'Y': 'U',
            'R': 'F',
            'G': 'R',
            'B': 'L',
            'O': 'B',
            'W': 'D'
        }

        move_string = ""
        for move in moves:
            face_color = move_map[move[0].name[0]]
            direction = "'" if move[1] == Direction.ANTICLOCKWISE else ""
            move_string = move_string + " " + face_color+ direction
        
        return move_string


def load_cube_from_json(cube_json_dict):
    color_map = {
        "W": Color.WHITE,
        "B": Color.BLUE,
        "Y": Color.YELLOW,
        "R": Color.RED,
        "G": Color.GREEN,
        "O": Color.ORANGE
    }
    cube_state = dict()
    for color in cube_json_dict:
        cube_state[color_map[color]] = dict()
        for key, value in cube_json_dict[color].items():
            if len(key)==1:
                neighbours = color_map[key]
            else:
                neighbours = (color_map[key[0]], color_map[key[1]])
            cube_state[color_map[color]][neighbours] = color_map[value]
    return cube_state

if __name__ == "__main__":
    cube = Cube()

    # Top Color
    top = Color.YELLOW

    # cube.rotate(Color.ORANGE)
    # print("\nrotate orange\n")
    # cube.display_cube()

    # cube.undo()
    # print("\nundo\n")
    # cube.display_cube()

    # cube_json_dict = {"W":{"B":"O","BO":"W","OG":"W","G":"G","O":"O","GR":"Y","R":"B","RB":"B"},"B":{"Y":"W","R":"R","W":"W","OW":"B","RY":"W","WR":"Y","O":"G","YO":"G"},"Y":{"B":"B","G":"W","RG":"R","BR":"G","GO":"O","R":"B","O":"Y","OB":"Y"},"R":{"B":"W","GY":"B","YB":"O","WG":"B","Y":"Y","W":"R","BW":"R","G":"Y"},"G":{"Y":"G","YR":"W","WO":"R","W":"O","O":"B","OY":"Y","RW":"O","R":"G"},"O":{"WB":"O","GW":"G","W":"Y","G":"O","YG":"G","B":"R","Y":"R","BY":"R"}}
    cube_json_dict = {"W":{"R":"R","G":"W","OG":"B","BO":"R","RB":"W","GR":"B","O":"R","B":"Y"},"O":{"G":"W","GW":"O","BY":"W","WB":"G","Y":"O","B":"Y","W":"B","YG":"Y"},"G":{"O":"B","R":"W","W":"O","WO":"W","RW":"Y","OY":"R","Y":"G","YR":"R"},"R":{"W":"W","G":"G","BW":"O","B":"B","YB":"G","WG":"O","GY":"Y","Y":"G"},"B":{"YO":"R","OW":"W","WR":"G","O":"O","R":"O","RY":"Y","Y":"B","W":"R"},"Y":{"OB":"B","O":"G","BR":"O","B":"Y","GO":"B","G":"R","RG":"G","R":"Y"}}

    cube = Cube(load_cube_from_json(cube_json_dict))
    cube.display_cube(top, Color.ORANGE)
    # exit()
    # cube.shuffle(seed=200)
    # print("\n Shuffled\n")
    # cube.display_cube(top)

    cube.moves = []
    solver = Solver(cube)

    solver.solve_cube(top)

    print("\n Final\n")
    cube.display_cube(top)


    print(f"\nMoves: {len(solver.cube.moves)}\n", moves_to_string(solver.cube.moves))

    # save_cube(cube, "cube.json")







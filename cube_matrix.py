# solving based on rubix original guide: 
# https://cdn.prod.website-files.com/65849828bf90a121b81dc3a5/65afea09c4f7a02afbb9d876_Rubiks_SolutionGuide_3x3-Original.pdf

import time
import numpy as np
from copy import deepcopy
import random


# define colors

WHITE = 0
ORANGE = 1
BLUE = 2
RED = 3
GREEN = 4
YELLOW = 5

colors = [WHITE, ORANGE, BLUE, RED, GREEN, YELLOW]

"""
            Y Y Y
            Y Y Y
            Y Y Y
            G G G
            G G G
            G G G
      R R R W W W O O O
      R R R W W W O O O
      R R R W W W O O O
            B B B
            B B B
            B B B
"""

opposite_faces = {WHITE: YELLOW, YELLOW:WHITE, BLUE: GREEN, GREEN: BLUE, RED: ORANGE, ORANGE: RED}

# Cube state
# The cube is represented as a list of 6 faces, each face is a 3x3 matrix
cube = [[[face_color, face_color, face_color] for _ in range(3)] for face_color in range(6)]
# cube = np.array(cube)

def test_cube():
    # Test function to print the cube state
    for i, face in enumerate(cube):
        if face[1][1] != colors[i]:
            raise ValueError("Cube state is incorrect")
        
test_cube()


def display_cube(rewrite=False):
    """Print the cube in a fixed block with ANSI colors, overwriting the previous one."""

    import sys

    # Enable ANSI colors on Windows
    def _enable_vt_mode():
        if sys.platform.startswith("win"):
            try:
                import ctypes
                kernel32 = ctypes.windll.kernel32
                handle = kernel32.GetStdHandle(-11)
                mode = ctypes.c_uint()
                if kernel32.GetConsoleMode(handle, ctypes.byref(mode)):
                    ENABLE_VIRTUAL_TERMINAL_PROCESSING = 0x0004
                    new_mode = mode.value | ENABLE_VIRTUAL_TERMINAL_PROCESSING
                    kernel32.SetConsoleMode(handle, new_mode)
            except Exception:
                return False
        return True

    _enable_vt_mode()

    # color in background - tiles
    # RESET = "\033[0m"
    # ansi_color_map = {
    #     "W": "\033[107m  \033[0m",       # White
    #     "Y": "\033[103m  \033[0m",       # Yellow
    #     "G": "\033[102m  \033[0m",       # Green
    #     "B": "\033[104m  \033[0m",       # Blue
    #     "R": "\033[101m  \033[0m",       # Red
    #     "O": "\033[48;5;208m  \033[0m",  # Orange (256-color)
    # }

    # color in letters - easier to see
    RESET = "\033[0m"
    ansi_color_map = {
        "W": "\033[97mW \033[0m",   # White
        "O": "\033[38;5;208mO \033[0m",  # Orange
        "B": "\033[94mB \033[0m",   # Blue
        "R": "\033[91mR \033[0m",   # Red
        "G": "\033[92mG \033[0m",   # Green
        "Y": "\033[93mY \033[0m",   # Yellow
    }
    color_map = {
        WHITE: ansi_color_map['W'],
        ORANGE: ansi_color_map['O'],
        BLUE: ansi_color_map['B'],
        RED: ansi_color_map['R'],
        GREEN: ansi_color_map['G'],
        YELLOW: ansi_color_map['Y']
    }

    lines = []

    # Top face (yellow)
    for row in cube[YELLOW]:
        lines.append("  " * 6 + "".join(color_map[c] for c in row))

    # Front face (green)
    for row in cube[GREEN]:
        lines.append("  " * 6 + "".join(color_map[c] for c in row))

    # Middle band: red | white | orange
    for red, white, orange in zip(cube[RED], cube[WHITE], cube[ORANGE]):
        lines.append(
            "  " * 3
            + "".join(color_map[c] for c in red)
            + "".join(color_map[c] for c in white)
            + "".join(color_map[c] for c in orange)
        )

    # Bottom face (blue)
    for row in cube[BLUE]:
        lines.append("  " * 6 + "".join(color_map[c] for c in row))

    # Overwrite previous block if it exists
    if rewrite:
        last = getattr(display_cube, "_last_height", 0)
        if last:
            sys.stdout.write(f"\x1b[{last}A")
            for _ in range(last):
                sys.stdout.write("\x1b[2K")
                sys.stdout.write("\x1b[1E")
            sys.stdout.write(f"\x1b[{last}F")

    for line in lines:
        print(line)

    display_cube._last_height = len(lines)

color_map = {
        WHITE: 'W',
        ORANGE: 'O',
        BLUE: 'B',
        RED: 'R',
        GREEN: 'G',
        YELLOW: 'Y'
    }

def display_simple():
    lines = []
    for row in cube[YELLOW]:
        lines.append("  "*6 + f"{color_map[row[0]]} {color_map[row[1]]} {color_map[row[2]]}")
    for row in cube[GREEN]:
        lines.append("  "*6 + f"{color_map[row[0]]} {color_map[row[1]]} {color_map[row[2]]}")
    for red, white, orange in zip(cube[RED], cube[WHITE], cube[ORANGE]):
        lines.append(
            "  "*3
            + f"{color_map[red[0]]} {color_map[red[1]]} {color_map[red[2]]} "
            + f"{color_map[white[0]]} {color_map[white[1]]} {color_map[white[2]]} "
            + f"{color_map[orange[0]]} {color_map[orange[1]]} {color_map[orange[2]]}"
        )
    for row in cube[BLUE]:
        lines.append("  "*6 + f"{color_map[row[0]]} {color_map[row[1]]} {color_map[row[2]]}")

    for line in lines:
        print(line)


def display_matrix(face):
    for row in face:
        print(" ".join(color_map[c] for c in row))


# move is defined as rotating a face 90 degrees clockwise/anticlockwise
# move is represented as a tuple (face_index, direction)
# direction: 1 for clockwise, -1 for anticlockwise


# neighbour edges mappings (-ve means reverse order. eg. for Orange TOP edge is Green face BOTTOM edge in reverse order)
TOP = 1
RIGHT = 2
BOTTOM = 3
LEFT = 4

direction_map = {TOP: "TOP", RIGHT: "RIGHT", BOTTOM: "BOTTOM", LEFT: "LEFT", -TOP: "-TOP", -RIGHT: "-RIGHT", -BOTTOM: "-BOTTOM", -LEFT: "-LEFT"}

neighbour = {}
for color in colors:
    neighbour[color] = {TOP: None, RIGHT: None, BOTTOM: None, LEFT: None}

# # White
# neighbour[WHITE][TOP] = (GREEN, BOTTOM)
# neighbour[WHITE][RIGHT] = (ORANGE, LEFT)
# neighbour[WHITE][BOTTOM] = (BLUE, TOP)
# neighbour[WHITE][LEFT] = (RED, RIGHT)

# # Orange
# neighbour[ORANGE][TOP] = (GREEN, -RIGHT)
# neighbour[ORANGE][RIGHT] = (YELLOW, -RIGHT)
# neighbour[ORANGE][BOTTOM] = (BLUE, RIGHT)
# neighbour[ORANGE][LEFT] = (WHITE, RIGHT)

# # Blue
# neighbour[BLUE][TOP] = (WHITE, BOTTOM)
# neighbour[BLUE][RIGHT] = (ORANGE, BOTTOM)
# neighbour[BLUE][BOTTOM] = (YELLOW, TOP)
# neighbour[BLUE][LEFT] = (RED, -BOTTOM)

# # Red
# neighbour[RED][TOP] = (GREEN, LEFT)
# neighbour[RED][RIGHT] = (WHITE, LEFT)
# neighbour[RED][BOTTOM] = (BLUE, -LEFT)
# neighbour[RED][LEFT] = (YELLOW, -LEFT)

# # Green
# neighbour[GREEN][TOP] = (YELLOW, BOTTOM)
# neighbour[GREEN][RIGHT] = (ORANGE, -TOP)
# neighbour[GREEN][BOTTOM] = (WHITE, TOP)
# neighbour[GREEN][LEFT] = (RED, TOP)

# # Yellow
# neighbour[YELLOW][TOP] = (BLUE, BOTTOM)
# neighbour[YELLOW][RIGHT] = (ORANGE, -RIGHT)
# neighbour[YELLOW][BOTTOM] = (GREEN, TOP)
# neighbour[YELLOW][LEFT] = (RED, -LEFT)

# White
neighbour[WHITE][TOP] = (GREEN, -BOTTOM)
neighbour[WHITE][RIGHT] = (ORANGE, -LEFT)
neighbour[WHITE][BOTTOM] = (BLUE, -TOP)
neighbour[WHITE][LEFT] = (RED, -RIGHT)

# Orange
neighbour[ORANGE][TOP] = (GREEN, -RIGHT)
neighbour[ORANGE][RIGHT] = (YELLOW, -RIGHT)
neighbour[ORANGE][BOTTOM] = (BLUE, -RIGHT)
neighbour[ORANGE][LEFT] = (WHITE, -RIGHT)

# Blue
neighbour[BLUE][TOP] = (WHITE, -BOTTOM)
neighbour[BLUE][RIGHT] = (ORANGE, -BOTTOM)
neighbour[BLUE][BOTTOM] = (YELLOW, -TOP)
neighbour[BLUE][LEFT] = (RED, -BOTTOM)

# Red
neighbour[RED][TOP] = (GREEN, -LEFT)
neighbour[RED][RIGHT] = (WHITE, -LEFT)
neighbour[RED][BOTTOM] = (BLUE, -LEFT)
neighbour[RED][LEFT] = (YELLOW, -LEFT)

# Green
neighbour[GREEN][TOP] = (YELLOW, -BOTTOM)
neighbour[GREEN][RIGHT] = (ORANGE, -TOP)
neighbour[GREEN][BOTTOM] = (WHITE, -TOP)
neighbour[GREEN][LEFT] = (RED, -TOP)

# Yellow
neighbour[YELLOW][TOP] = (BLUE, -BOTTOM)
neighbour[YELLOW][RIGHT] = (ORANGE, -RIGHT)
neighbour[YELLOW][BOTTOM] = (GREEN, -TOP)
neighbour[YELLOW][LEFT] = (RED, -LEFT)


def get_edge_colors(arr, edge):
    # if edge == TOP:
    #     return arr[0][:]
    # if edge == -TOP:
    #     return arr[0][::-1]
    # if edge == RIGHT:
    #     return [arr[i][2] for i in range(3)]
    # if edge == -RIGHT:
    #     return [arr[2-i][2] for i in range(3)]
    # if edge == BOTTOM:
    #     return arr[2][:]
    # if edge == -BOTTOM:
    #     return arr[2][::-1]
    # if edge == LEFT:
    #     return [arr[i][0] for i in range(3)]
    # if edge == -LEFT:
    #     return [arr[2-i][0] for i in range(3)]
    if edge == TOP:
        return arr[0][:]
    if edge == -TOP:
        return arr[0][::-1]
    if edge == RIGHT:
        return [arr[i][2] for i in range(3)]
    if edge == -RIGHT:
        return [arr[2-i][2] for i in range(3)]
    if edge == BOTTOM:
        return arr[2][::-1]
    if edge == -BOTTOM:
        return arr[2][:]
    if edge == LEFT:
        return [arr[2-i][0] for i in range(3)]
    if edge == -LEFT:
        return [arr[i][0] for i in range(3)]


def replace_edge(face, edge, to_face, to_edge):
    # if edge == TOP:
    #     face[0][:] = get_edge_colors(to_face, to_edge)
    # if edge == -TOP:
    #     face[0][::-1] = get_edge_colors(to_face, to_edge)
    # if edge == RIGHT:
    #     to_values = get_edge_colors(to_face, to_edge)
    #     for i in range(3):
    #         face[i][2] = to_values[i]
    # if edge == -RIGHT:
    #     to_values = get_edge_colors(to_face, to_edge)
    #     for i in range(3):
    #         face[2-i][2] = to_values[i]
    # if edge == BOTTOM:
    #     face[2][:] = get_edge_colors(to_face, to_edge)
    # if edge == -BOTTOM:
    #     face[2][::-1] = get_edge_colors(to_face, to_edge)
    # if edge == LEFT:
    #     to_values = get_edge_colors(to_face, to_edge)
    #     for i in range(3):
    #         face[i][0] = to_values[i]
    # if edge == -LEFT:
    #     to_values = get_edge_colors(to_face, to_edge)
    #     for i in range(3):
    #         face[2-i][0] = to_values[i]

    if edge == TOP:
        face[0][:] = get_edge_colors(to_face, to_edge)
    if edge == -TOP:
        face[0][::-1] = get_edge_colors(to_face, to_edge)
    if edge == RIGHT:
        to_values = get_edge_colors(to_face, to_edge)
        for i in range(3):
            face[i][2] = to_values[i]
    if edge == -RIGHT:
        to_values = get_edge_colors(to_face, to_edge)
        for i in range(3):
            face[2-i][2] = to_values[i]
    if edge == BOTTOM:
        face[2][::-1] = get_edge_colors(to_face, to_edge)
    if edge == -BOTTOM:
        face[2][:] = get_edge_colors(to_face, to_edge)
    if edge == LEFT:
        to_values = get_edge_colors(to_face, to_edge)
        for i in range(3):
            face[2-i][0] = to_values[i]
    if edge == -LEFT:
        to_values = get_edge_colors(to_face, to_edge)
        for i in range(3):
            face[i][0] = to_values[i]

def get_rotated_matrix(face, clockwise=True):
    rotated_face = deepcopy(face)
    if clockwise:
        for i in range(3):
            for j in range(3):
                rotated_face[i][j] = face[2-j][i]
    else:
        for i in range(3):
            for j in range(3):
                rotated_face[i][j] = face[j][2-i]
    return rotated_face
    

def rotate_face(color, direction):
    orig_cube = deepcopy(cube)
    if direction == 1:  # Clockwise
        # rotate the matrix
        face = cube[color]
        rotated_face = get_rotated_matrix(face, clockwise=True)
        for i in range(3):
            for j in range(3):
                face[i][j] = rotated_face[i][j]
        
        # rotate the edges
        prev_edge = LEFT
        for edge in [TOP, RIGHT, BOTTOM, LEFT]:
            neighbour_color, neighbour_edge = neighbour[color][edge]
            prev_neighbour_color, prev_neighbour_edge = neighbour[color][prev_edge]

            replace_edge(cube[neighbour_color], neighbour_edge, orig_cube[prev_neighbour_color], prev_neighbour_edge)
            prev_edge = edge

    elif direction == -1:  # Anticlockwise
        # rotate the matrix
        face = cube[color]
        rotated_face = get_rotated_matrix(face, clockwise=False)
        for i in range(3):
            for j in range(3):
                face[i][j] = rotated_face[i][j]
        
        # rotate the edges
        prev_neighbour_edge = RIGHT
        for edge in [TOP, LEFT, BOTTOM, RIGHT]:
            neighbour_color, neighbour_edge = neighbour[color][edge]
            prev_neighbour_color, prev_neighbour_edge = neighbour[color][prev_neighbour_edge]

            replace_edge(cube[neighbour_color], neighbour_edge, orig_cube[prev_neighbour_color], prev_neighbour_edge)
            prev_neighbour_edge = edge
    else:
        raise ValueError("Direction must be 1 (clockwise) or -1 (anticlockwise)")


random.seed(100)
def shuffle():
    face = random.choice(colors)
    direction = random.choice([1, -1])
    rotate_face(face, direction)
    return (face, direction)


# display_simple()
for _ in range(10):
    time.sleep(0.1)
    shuffle()

print('\nShuffled\n')
# display_simple()
display_cube()


# solving based on rubix original guide: 
# https://cdn.prod.website-files.com/65849828bf90a121b81dc3a5/65afea09c4f7a02afbb9d876_Rubiks_SolutionGuide_3x3-Original.pdf

# 1. solve first layer
TOP_COLOR = WHITE
BOTTOM_COLOR = opposite_faces[TOP_COLOR]


def find_right_color(top_color, front_color):
    prev= LEFT
    for edge in [TOP, RIGHT, BOTTOM, LEFT]:
        color, edge_dir = neighbour[top_color][edge]
        if color == front_color:
            return neighbour[top_color][prev][0]
        prev = edge
    raise Exception(f"front color {front_color} not adjascent to top color {top_color}")


def get_oriented_faces(top_color, front_color, right_color):
    top_face = cube[top_color]
    front_face = cube[front_color]
    right_face = cube[right_color]
    for edge in [TOP, RIGHT, BOTTOM, LEFT]:
        if neighbour[top_color][edge][0] == front_color:
            front_wrt_top_orig = edge
            top_wrt_front_orig = neighbour[top_color][edge][1]
            top_wrt_front_orig = abs(top_wrt_front_orig)  # ignore direction for rotation
            
    # get rotated top face
    if front_wrt_top_orig == TOP:  # 180
        rotated_top_face = get_rotated_matrix(top_face, clockwise=True)
        rotated_top_face = get_rotated_matrix(rotated_top_face, clockwise=True)
    if front_wrt_top_orig == RIGHT:  # clockwise
        rotated_top_face = get_rotated_matrix(top_face, clockwise=True)
    if front_wrt_top_orig == BOTTOM:  # 0
        rotated_top_face = deepcopy(top_face)
    if front_wrt_top_orig == LEFT:  # anticlockwise
        rotated_top_face = get_rotated_matrix(top_face, clockwise=False)


    # get rotated front face
    if top_wrt_front_orig == TOP:  # 0
        rotated_front_face = deepcopy(front_face)
    if top_wrt_front_orig == RIGHT:  # anticlockwise
        rotated_front_face = get_rotated_matrix(front_face, clockwise=False)
    if top_wrt_front_orig == BOTTOM:  # 180
        rotated_front_face = get_rotated_matrix(front_face, clockwise=True)
        rotated_front_face = get_rotated_matrix(rotated_front_face, clockwise=True)
    if top_wrt_front_orig == LEFT:  # clockwise
        rotated_front_face = get_rotated_matrix(front_face, clockwise=True)

    # get rotated right face
    for edge in [TOP, RIGHT, BOTTOM, LEFT]:
        if neighbour[top_color][edge][0] == right_color:
            top_wrt_right_orig = neighbour[top_color][edge][1]
            top_wrt_right_orig = abs(top_wrt_right_orig)  # ignore direction for rotation
    
    if top_wrt_right_orig == TOP:  # 0
        rotated_right_face = deepcopy(right_face)
    if top_wrt_right_orig == RIGHT:  # anticlockwise
        rotated_right_face = get_rotated_matrix(right_face, clockwise=False)
    if top_wrt_right_orig == BOTTOM:  # 180
        rotated_right_face = get_rotated_matrix(right_face, clockwise=True)
        rotated_right_face = get_rotated_matrix(rotated_right_face, clockwise=True)
    if top_wrt_right_orig == LEFT:  # clockwise
        rotated_right_face = get_rotated_matrix(right_face, clockwise=True)
            
    return rotated_top_face, rotated_front_face, rotated_right_face

# 1.1 CREATE DAISY (plus sign) on first layer (not necessarily matching side colors)
# 1.1.1 Action 1 - check BOTTOM_COLOR edge piece on top layer - leave as it is
print("1.1.1: Checking for BOTTOM_COLOR edge pieces on TOP layer")
for i in range(3):
    for j in range(3):
        if cube[TOP_COLOR][i][j] == BOTTOM_COLOR:
            pass
            # print(f"\nfound BOTTOM_COLOR piece at TOP face position ({i},{j})\n")

# 1.1.2 Move middle layer BOTTOM_COLOR edge piece to top layer
print("1.1.2: Checking for BOTTOM_COLOR edge pieces on MIDDLE layer")
top_adjascent_colors = [color for color in colors if color not in [TOP_COLOR, BOTTOM_COLOR]]

print()
for i in range(4):  # loop 4 times to ensure all pieces are moved to first layer, since rotation may bring the BOTTOM piece to middle alread seen faces
    for front_color in top_adjascent_colors:
        right_color = find_right_color(TOP_COLOR, front_color)
        print(f"Checking {color_map[front_color]}")
        # check if middle layer has BOTOM_COLOR in middle piece
        
        while True:
            top_face_rot, front_face_rot, right_face_rot = get_oriented_faces(TOP_COLOR, front_color, right_color)
            if front_face_rot[1][0] == BOTTOM_COLOR or front_face_rot[1][2] == BOTTOM_COLOR:
                print(f" found BOTTOM_COLOR piece in middle layer")
                # check for existing color on top layer at this side
                color_exists =  top_face_rot[2][1] == BOTTOM_COLOR or front_face_rot[0][1] == BOTTOM_COLOR
                if color_exists:
                    print("BOTTOM_COLOR color exists on top layer, rotating top face")
                    rotate_face(TOP_COLOR, direction=1)
                else:
                    if front_face_rot[1][0] == BOTTOM_COLOR:
                        print("rotating front face clockwise")
                        rotate_face(front_color, direction=1)
                    else:
                        print("rotating front face anti-clockwise")
                        rotate_face(front_color, direction=-1)

                display_cube()
            else:
                break

print('\nMoved edge pieces of middle layer\n')
display_cube()


print("\n1.1.3: Checking for BOTTOM_COLOR edge pieces on Bottom layer")
for front_color in top_adjascent_colors:
    right_color = find_right_color(TOP_COLOR, front_color)
    while True:
        top_face_rot, front_face_rot, right_face_rot = get_oriented_faces(TOP_COLOR, front_color, right_color)
        # check connecting edge of bottom face
        found_in_bottom_layer = False
        for edge in [TOP, RIGHT, BOTTOM, LEFT]:
            neighbour_color, neighbour_edge = neighbour[front_color][edge]
            if neighbour_color == BOTTOM_COLOR:
                bottom_edge_colors = get_edge_colors(cube[neighbour_color], neighbour_edge)
                found_in_bottom_layer = bottom_edge_colors[1] == BOTTOM_COLOR
                print(f"found in {color_map[front_color]} in bottom layer", direction_map[neighbour_edge], bottom_edge_colors)
        
        # check lower edge of front face
        if front_face_rot[2][1] == BOTTOM_COLOR:
            found_in_bottom_layer = True
            print(f"found in {color_map[front_color]} lower edge")
        
        if found_in_bottom_layer:
            # check for existing color on top layer at this side
            color_exists =  top_face_rot[2][1] == BOTTOM_COLOR or front_face_rot[0][1] == BOTTOM_COLOR
            if color_exists:
                # print("BOTTOM_COLOR color exists on top layer, rotating top face")
                rotate_face(TOP_COLOR, direction=1)
                # print(f"\nfound in {color_map[front_color]} Clash, rotate top\n")
                # display_cube()
            else:
                rotate_face(front_color, direction=1)
                # print(f"\nfound in {color_map[front_color]} good, rotate Front one \n")
                # display_cube()
                rotate_face(front_color, direction=1)
                # print(f"\nfound in {color_map[front_color]} good, rotate Front two\n")
                # display_cube()
            
        else:
            break

print('\nPartial Daisy\n')
display_cube()


print("\n1.1.3: Flip any edges on TOP to form Daisy (plus sign)")
for i in range(4):
    for front_color in top_adjascent_colors:
        right_color = find_right_color(TOP_COLOR, front_color)
        top_face_rot, front_face_rot, right_face_rot = get_oriented_faces(TOP_COLOR, front_color, right_color)

        if right_face_rot[0][1] == BOTTOM_COLOR:
            rotate_face(right_color, direction=-1)
            rotate_face(TOP_COLOR, direction=1)
            rotate_face(front_color, direction=-1)
    
    if cube[TOP_COLOR][0][1] == BOTTOM_COLOR and cube[TOP_COLOR][1][0] == BOTTOM_COLOR \
          and cube[TOP_COLOR][1][2] != BOTTOM_COLOR or cube[TOP_COLOR][2][1] != BOTTOM_COLOR:
        break

print("\Daisy\n")
display_cube()

print("\n1.2: Create a BOTTOM_COLOR Cross with matching colors on the bottom side of cube")
for front_color in top_adjascent_colors:
    right_color = find_right_color(TOP_COLOR, front_color)
    
    for i in range(3):
        top_face_rot, front_face_rot, right_face_rot = get_oriented_faces(TOP_COLOR, front_color, right_color)
        if front_face_rot[0][1] != front_color:
            rotate_face(TOP_COLOR, direction=-1)
        else:
            rotate_face(front_color, direction=1)
            rotate_face(front_color, direction=1)
            break
    


print("\Cross\n")
display_cube()

print("\n1.3: Fix the Corners of First Layer")


# Flip the Cube upside down
TOP_COLOR = BOTTOM_COLOR
BOTTOM_COLOR = opposite_faces[TOP_COLOR]

top_adjascent_colors = [color for color in colors if color not in [TOP_COLOR, BOTTOM_COLOR]]

print("\n1.3.1: Send any corner (of TOP_COLOR) in first layer that is not properly oriented to bottom layer")

# send incorrect top layer corner to bottom
# if any corner facing down, make it face up
# 

# send any one top layer corner (incorrect) to bottom layer
for front_color in top_adjascent_colors:
    right_color = find_right_color(TOP_COLOR, front_color)
    top_face_rot, front_face_rot, right_face_rot = get_oriented_faces(TOP_COLOR, front_color, right_color)

    # if corner is on top layer
    if top_face_rot[2][2] == TOP_COLOR or front_face_rot[0][2] == TOP_COLOR or right_face_rot[0][0] == TOP_COLOR:
        # if corner is not properly oriented
        if front_face_rot[0][2] != front_color or right_face_rot[0][0] != right_color:
            # bring to bottom layer
            rotate_face(right_color, direction=-1)
            rotate_face(BOTTOM_COLOR, direction=-1)
            rotate_face(right_color, direction=1)
            break

# still some incorrect corners may be on top layer - its ok

# if any bottom layer corner has TOP color facing down, make it face up
for front_color in top_adjascent_colors:
    # assume front color is top and bottom color is at front
    right_color = find_right_color(front_color, BOTTOM_COLOR)
    front_face_rot, bottom_face_rot, right_face_rot_ignore = get_oriented_faces(front_color, BOTTOM_COLOR, right_color)

    if bottom_face_rot[0][2] == TOP_COLOR:
        rotate_face(front_color, direction=1)
        rotate_face(BOTTOM_COLOR, direction=-1)
        rotate_face(front_color, direction=-1)
        rotate_face(BOTTOM_COLOR, direction=1)
        break


# bring corner in bottom layer to correct position
for front_color in top_adjascent_colors:
    right_color = find_right_color(TOP_COLOR, front_color)
    top_face_rot, front_face_rot, right_face_rot = get_oriented_faces(TOP_COLOR, front_color, right_color)
    


    # print(f"{color_map[adjascent_color]} edge colors: ")
    # display_matrix([front_face_rot[0]])



# for front_color in top_adjascent_colors:
#     if front[right_middle] == BOTTOM_COLOR:
#         check for existing
#         if exist:
#             rotate top
#         rotate front right clockwise
#     if again front[right_middle] == BOTTOM_COLOR:
#         check for existing
#                 if exist: 
#                     rotate top
#                 rotate front right clockwise
        

# top_rot, front_rot, right_rot = get_oriented_faces(ORANGE, GREEN, WHITE)

# display_matrix(top_rot)
# print()
# display_matrix(front_rot)

exit()



# display_simple()
display_cube()
while True:
    cmd = input("command [w,o,b,r,g,y] or [W,O,B,R,W,G,Y] (q to quit): ").strip()
    if cmd.lower() == "q" or cmd.lower() == "quit" or cmd == "":
        break
    
    # move cursor up one line to overwrite
    print("\x1b[1A", end="")

    if cmd == 'w':
        rotate_face(WHITE, 1)
    if cmd == 'o':
        rotate_face(ORANGE, 1)
    if cmd == 'b':
        rotate_face(BLUE, 1)
    if cmd == 'r':
        rotate_face(RED, 1)
    if cmd == 'g':
        rotate_face(GREEN, 1)
    if cmd == 'y':
        rotate_face(YELLOW, 1)

    # anticlockwise
    if cmd == 'W':
        rotate_face(WHITE, -1)
    if cmd == 'O':
        rotate_face(ORANGE, -1)
    if cmd == 'B':
        rotate_face(BLUE, -1)
    if cmd == 'R':
        rotate_face(RED, -1)
    if cmd == 'G':
        rotate_face(GREEN, -1)
    if cmd == 'Y':
        rotate_face(YELLOW, -1)

    # display_simple()
    display_cube()

exit()
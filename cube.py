
from enum import Enum
import random
from copy import deepcopy


class Color(Enum):
    WHITE = 0
    ORANGE = 1
    BLUE = 2
    RED = 3
    GREEN = 4
    YELLOW = 5


class Direction(Enum):
    CLOCKWISE = 1
    ANTICLOCKWISE = -1


OPPPOSITES = {
    Color.WHITE: Color.YELLOW, Color.YELLOW: Color.WHITE,
    Color.BLUE: Color.GREEN, Color.GREEN: Color.BLUE,
    Color.RED: Color.ORANGE, Color.ORANGE: Color.RED
}

# triplets (top, front, right) - Represent Relative Face Orientation
TRIPLETS = []

def initialzie_triplets():

    def add_triplets_for_color(color):
        for i in range(3):
            top, front, right = TRIPLETS[-1]
            if top != color:
                raise Exception("Invalid triplet")
            TRIPLETS.append((top, right, OPPPOSITES[front]))

    TRIPLETS.append((Color.YELLOW, Color.RED, Color.GREEN))
    add_triplets_for_color(Color.YELLOW)

    TRIPLETS.append((Color.RED, Color.GREEN, Color.YELLOW))
    add_triplets_for_color(Color.RED)

    TRIPLETS.append((Color.GREEN, Color.YELLOW, Color.RED))
    add_triplets_for_color(Color.GREEN)

    TRIPLETS.append((Color.WHITE, Color.BLUE, Color.ORANGE))
    add_triplets_for_color(Color.WHITE)

    TRIPLETS.append((Color.BLUE, Color.ORANGE, Color.WHITE))
    add_triplets_for_color(Color.BLUE)

    TRIPLETS.append((Color.ORANGE, Color.WHITE, Color.BLUE))
    add_triplets_for_color(Color.ORANGE)


initialzie_triplets()


def get_clockwise_triplets_for_color(color):
    color_triplets = []
    for triplet in TRIPLETS:
        if triplet[0] == color:
            color_triplets.append(triplet)

    clockwise_tripletes = [color_triplets[0]]
    
    for i in range(3):
        prev_t, prev_f, prev_r = clockwise_tripletes[-1]
        for t, f, r in color_triplets[1:]:
            if r == prev_f:
                clockwise_tripletes.append((t, f, r))
                break
    
    if len(clockwise_tripletes) != 4:
        raise Exception("Invalid triplets")
    return clockwise_tripletes


class Cube:
    """
    Cube is represented as a dictionary with 6 colors as keys representing 6 faces.
    Each face is represented as a dictionary with keys as the neighbour face(s) and the value as color of the piece between the face and neighbour face(s).
    For edge pieces, the key is the neighbour face color. For corner pieces, the key is a tuple of neighbour faces colors attached to that piece.
    Cube can be rotated around a color, in clockwise or anticlockwise direction.
    """
    
    def __init__(self, cube_state=None):
        if cube_state:
            self.cube = cube_state
        else:
            self.cube = dict()

            for color in Color:
                self.cube[color] = dict()
                color_triplets = get_clockwise_triplets_for_color(color)
                # corners
                for triplet in color_triplets:
                    self.cube[color][(triplet[1], triplet[2])] = color
                # edges
                for triplet in color_triplets:
                    self.cube[color][triplet[1]] = color

        self.moves = []

        # for display
        self._last_height = 0


    def get_corner_colors(self, top, front, right):
        corner_top = self.cube[top][(front, right)]
        corner_front = self.cube[front][(right, top)]
        corner_right = self.cube[right][(top, front)]

        return (corner_top, corner_front, corner_right)
        

    def rotate(self, color, direction=Direction.CLOCKWISE):
        self.moves.append((color, direction))

        if direction == Direction.CLOCKWISE:
            orig = deepcopy(self.cube)
            color_triplets = get_clockwise_triplets_for_color(color)
            prev_triplet = color_triplets[-1]
            for triplet in color_triplets:
                top, front, right = triplet
                
                # update front edge
                self.cube[color][front] = orig[color][right]
                
                # update front neighbour edge
                self.cube[front][color] = orig[right][color]
                
                # update front right corner
                back = prev_triplet[2]
                self.cube[color][(front, right)] = orig[color][(right, back)]

                # update front and right neighbours corners
                self.cube[front][(right, color)] = orig[right][(back, color)]
                self.cube[right][(color, front)] = orig[back][(color, right)]

                prev_triplet = triplet

        elif direction == Direction.ANTICLOCKWISE:
            orig = deepcopy(self.cube)
            color_triplets = get_clockwise_triplets_for_color(color)
            for index, triplet in enumerate(color_triplets):
                top, front, right = triplet
                next_triplet = color_triplets[(index+1) % 4]
                left = next_triplet[1]
                
                # update right edge
                self.cube[color][right] = orig[color][front]
                
                # update right neighbour edge
                self.cube[right][color] = orig[front][color]

                # update front right corner
                self.cube[color][(front, right)] = orig[color][(left, front)]

                # update front and right neighbours corners
                self.cube[front][(right, color)] = orig[left][(front, color)]
                self.cube[right][(color, front)] = orig[front][(color, left)]

        else:
            raise ValueError("Invalid Direction")


    def shuffle(self, steps=10, seed=100):
        random.seed(seed)
        for step in range(steps):
            color = random.choice([c for c in Color])
            direction = random.choice([d for d in Direction])
            self.rotate(color, direction)
            

    def undo(self):
        try:
            last_move = self.moves[-1]
            opp_dir = Direction.ANTICLOCKWISE if last_move[1] == Direction.CLOCKWISE else Direction.CLOCKWISE
            self.rotate(last_move[0], opp_dir)
            self.moves.pop()
            self.moves.pop()
        except IndexError:
            print("Cannot Undo further")

    
    def get_face_matrix(self, color, top_color):

        if OPPPOSITES[top_color] == color:
            raise Exception("Invalid Front and Top Colors")
        
        front_matrix = [[None, None, None] for i in range(3)]

        front_triplets = get_clockwise_triplets_for_color(color)
        for triplet in front_triplets:

            if triplet[1] == top_color:
                front_matrix[0][0] = self.cube[color][(triplet[1], triplet[2])].value
                front_matrix[1][0] = self.cube[color][triplet[2]].value
                front_matrix[0][1] = self.cube[color][triplet[1]].value

            if triplet[2] == top_color:
                front_matrix[0][2] = self.cube[color][(triplet[1], triplet[2])].value
                front_matrix[1][2] = self.cube[color][triplet[1]].value
            
            if triplet[1] == OPPPOSITES[top_color]:
                front_matrix[2][1] = self.cube[color][triplet[1]].value
                front_matrix[2][2] = self.cube[color][(triplet[1], triplet[2])].value

            if triplet[2] == OPPPOSITES[top_color]:
                front_matrix[2][0] = self.cube[color][(triplet[1], triplet[2])].value
        
        front_matrix[1][1] = color.value

        return front_matrix

    def to_cube_matrix(self, front_color, top_color):

        """
        Convert cube from dictionary to 3D Matrix. In this the indices are Y=5, G=4 [Top], R=3, W=0 [Front], O=1, B=2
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

        if OPPPOSITES[top_color] == front_color:
            raise Exception("Invalid Front and Top Colors")
        
        cube_matrix = [[] for i in range(6)]

        cube_matrix[0] = self.get_face_matrix(color=front_color, top_color=top_color)

        top_triplets = get_clockwise_triplets_for_color(top_color)
        for triplet in top_triplets:
            if triplet[1] == front_color:
                right_color = triplet[2]
        
        cube_matrix[1] = self.get_face_matrix(color=right_color, top_color=top_color)
        
        left_color = OPPPOSITES[right_color]
        cube_matrix[3] = self.get_face_matrix(color=left_color, top_color=top_color)

        bottom_color = OPPPOSITES[top_color]
        cube_matrix[2] = self.get_face_matrix(color=bottom_color, top_color=front_color)

        back_color = OPPPOSITES[front_color]
        cube_matrix[4] = self.get_face_matrix(color=top_color, top_color=back_color)

        cube_matrix[5] = self.get_face_matrix(color=back_color, top_color=bottom_color)

        return cube_matrix


    def display_cube(self, front_color=Color.YELLOW, top_color=Color.ORANGE, rewrite=False):
        """Print the cube in a fixed block with ANSI colors, overwriting the previous one."""

        cube_matrix = self.to_cube_matrix(front_color, top_color)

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
            Color.WHITE.value: ansi_color_map['W'],
            Color.ORANGE.value: ansi_color_map['O'],
            Color.BLUE.value: ansi_color_map['B'],
            Color.RED.value: ansi_color_map['R'],
            Color.GREEN.value: ansi_color_map['G'],
            Color.YELLOW.value: ansi_color_map['Y']
        }

        lines = []

        # Top face (yellow)
        for row in cube_matrix[5]:
            lines.append("  " * 6 + "".join(color_map[c] for c in row))

        # Front face (green)
        for row in cube_matrix[4]:
            lines.append("  " * 6 + "".join(color_map[c] for c in row))

        # Middle band: red | white | orange
        for left, center, right in zip(cube_matrix[3], cube_matrix[0], cube_matrix[1]):
            lines.append(
                "  " * 3
                + "".join(color_map[c] for c in left)
                + "".join(color_map[c] for c in center)
                + "".join(color_map[c] for c in right)
            )

        # Bottom face (blue)
        for row in cube_matrix[2]:
            lines.append("  " * 6 + "".join(color_map[c] for c in row))

        # Overwrite previous block if it exists
        if rewrite:
            # last = getattr(self.display_cube, "_last_height", 0)
            last = self._last_height
            if last:
                sys.stdout.write(f"\x1b[{last}A")
                for _ in range(last):
                    sys.stdout.write("\x1b[2K")
                    sys.stdout.write("\x1b[1E")
                sys.stdout.write(f"\x1b[{last}F")

        for line in lines:
            print(line)

        self._last_height = len(lines)


if __name__ == "__main__":
    c = Cube()
    # print(c.cube[Color.WHITE])
    c.display_cube(front_color=Color.GREEN, top_color=Color.WHITE)

    c.rotate(Color.ORANGE)
    print("\nrotate orange\n")
    c.display_cube(front_color=Color.GREEN, top_color=Color.WHITE)

    c.undo()
    print("\nundo\n")
    c.display_cube(front_color=Color.GREEN, top_color=Color.WHITE)

    c.shuffle()
    print("\n Shuffled\n")
    c.display_cube(front_color=Color.GREEN, top_color=Color.WHITE)
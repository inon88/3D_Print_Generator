/* [Spacer] */
// Outer diameter
outer_diameter = 12; // [4:0.5:60]
// Hole diameter
hole_diameter = 5; // [1:0.1:40]
// Height
height = 8; // [1:0.5:60]
// Chamfer on the top and bottom edges
chamfer = 0.4; // [0:0.1:2]
// Hexagonal outside instead of round
hexagonal = false;

difference() {
    if (hexagonal)
        cylinder(h = height, d = outer_diameter, $fn = 6);
    else
        hull() {
            translate([0, 0, chamfer]) cylinder(h = max(height - 2 * chamfer, 0.01), d = outer_diameter, $fn = 96);
            cylinder(h = height, d = max(outer_diameter - 2 * chamfer, 0.1), $fn = 96);
        }
    translate([0, 0, -1]) cylinder(h = height + 2, d = min(hole_diameter, outer_diameter - 1), $fn = 48);
}

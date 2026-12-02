/* [Box] */
// Inside width (X)
inner_width = 60; // [20:1:200]
// Inside depth (Y)
inner_depth = 40; // [20:1:200]
// Inside height of the base (Z)
inner_height = 25; // [10:1:100]
// Wall thickness
wall = 2; // [1:0.2:6]
// Floor and lid thickness
floor_thickness = 2; // [1:0.2:6]

/* [Lid] */
// Gap between lid and box so it slides on
clearance = 0.3; // [0.1:0.05:1]
// Height of the lid lip that goes inside the box
lip_height = 5; // [2:0.5:15]
// Show the lid next to the box
show_lid = true;

module base() {
    difference() {
        cube([inner_width + 2 * wall, inner_depth + 2 * wall, inner_height + floor_thickness]);
        translate([wall, wall, floor_thickness])
            cube([inner_width, inner_depth, inner_height + 1]);
    }
}

module lid() {
    cube([inner_width + 2 * wall, inner_depth + 2 * wall, floor_thickness]);
    translate([wall + clearance, wall + clearance, floor_thickness])
        difference() {
            cube([inner_width - 2 * clearance, inner_depth - 2 * clearance, lip_height]);
            translate([wall, wall, -0.01])
                cube([inner_width - 2 * clearance - 2 * wall, inner_depth - 2 * clearance - 2 * wall, lip_height + 0.02]);
        }
}

base();
if (show_lid) translate([inner_width + 2 * wall + 10, 0, 0]) lid();

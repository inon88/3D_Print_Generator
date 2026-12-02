/* [Clip] */
// Cable diameter
cable_diameter = 6; // [2:0.5:20]
// Wall thickness around the cable
wall = 2; // [1:0.2:5]
// Clip width along the cable
clip_width = 10; // [4:1:40]
// Opening as a fraction of the cable diameter
opening = 0.7; // [0.3:0.05:0.95]

/* [Base] */
// Base plate thickness
base_thickness = 2.5; // [1:0.5:6]
// Screw hole diameter (0 = no hole)
screw_hole = 3.5; // [0:0.5:8]

outer = cable_diameter + 2 * wall;
base_length = outer + 16;

difference() {
    union() {
        translate([-base_length / 2, 0, 0]) cube([base_length, clip_width, base_thickness]);
        translate([0, 0, base_thickness + cable_diameter / 2 - 0.01 + wall])
            rotate([-90, 0, 0]) cylinder(h = clip_width, d = outer, $fn = 64);
    }
    translate([0, -1, base_thickness + cable_diameter / 2 - 0.01 + wall])
        rotate([-90, 0, 0]) cylinder(h = clip_width + 2, d = cable_diameter, $fn = 64);
    translate([-cable_diameter * opening / 2, -1, base_thickness + cable_diameter / 2 + wall])
        cube([cable_diameter * opening, clip_width + 2, outer]);
    if (screw_hole > 0)
        for (x = [-1, 1])
            translate([x * (base_length / 2 - 4), clip_width / 2, -1])
                cylinder(h = base_thickness + 2, d = screw_hole, $fn = 32);
}

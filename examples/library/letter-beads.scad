// @formforge-3mf-objects
/* [Text] */
// Letters to make. Every letter becomes its own separate bead.
text_value = "BTS";
// Font (any font installed on this device)
font_name = "Coiny:style=Regular";
// Letter height
font_size = 20; // [8:1:60]

/* [Body] */
// Total bead thickness (the extrusion)
thickness = 8; // [4:0.5:25]
// Width of the rim around the letter
border = 2; // [0.8:0.2:6]
// Space between the beads on the plate
letter_gap = 4; // [1:0.5:20]

/* [Raised letter] */
// How far the inset letter sticks out above the body
raised_height = 1.2; // [0:0.1:5]
// How deep the letter is sunk into the body
inset_depth = 1.2; // [0.4:0.1:4]

/* [Hole] */
// Hole for the cord (0 = no hole)
hole_diameter = 4; // [0:0.5:12]
// Where the cord goes through
hole_direction = "Sideways"; // [Sideways, Through the face]

/* [Colors] */
// Color of the body
body_color = "Red"; // [Red, Orange, Yellow, Green, Teal, Blue, Purple, Pink, White, Black]
// Color of the inset letter
text_color = "White"; // [Red, Orange, Yellow, Green, Teal, Blue, Purple, Pink, White, Black]

// The hole never gets wider than the bead is thick (minus a wall)
hole_d = min(hole_diameter, thickness - 1.6);

module glyph(c) {
    text(c, size = font_size, font = font_name, halign = "center", valign = "center", $fn = 32);
}

module cord_hole() {
    if (hole_d > 0) {
        if (hole_direction == "Sideways")
            translate([0, 0, thickness / 2]) rotate([0, 90, 0])
                cylinder(h = font_size * 3, d = hole_d, center = true, $fn = 32);
        else
            translate([0, 0, -1]) cylinder(h = thickness + raised_height + 2, d = hole_d, $fn = 32);
    }
}

// Body: the letter grown by the rim, with a pocket where the second letter sits.
module body(c) {
    difference() {
        linear_extrude(height = thickness) offset(r = border, $fn = 24) glyph(c);
        translate([0, 0, thickness - inset_depth]) linear_extrude(height = inset_depth + 1) glyph(c);
        cord_hole();
    }
}

// Inset letter: fills the pocket and stands out above the body.
module face(c) {
    difference() {
        translate([0, 0, thickness - inset_depth]) linear_extrude(height = inset_depth + raised_height) glyph(c);
        cord_hole();
    }
}

// Rough letter widths (OpenSCAD cannot measure text): narrow I/i/l, wide M/W.
function width_factor(c) =
    len(search(c, "Ii1lj!.,'|")) > 0 ? 0.45 :
    len(search(c, "MWmw@")) > 0 ? 1.2 : 0.9;
function bead_width(i) = font_size * width_factor(text_value[i]) + 2 * border;
function x_pos(i) = i == 0 ? bead_width(0) / 2 : x_pos(i - 1) + bead_width(i - 1) / 2 + letter_gap + bead_width(i) / 2;

if (len(text_value) > 0)
    for (i = [0 : len(text_value) - 1])
        if (text_value[i] != " ")
            translate([x_pos(i), 0, 0]) {
                color(body_color) body(text_value[i]);
                color(text_color) face(text_value[i]);
            }

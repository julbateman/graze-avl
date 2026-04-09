-- Seed data for Graze AVL
-- Popular Asheville venues for food trucks

INSERT INTO venues (name, address, lat, lng, category, appearance_count) VALUES
-- Breweries
('Burial Beer Co.', '40 Collier Ave, Asheville, NC 28801', 35.5823, -82.5534, 'brewery', 12),
('Highland Brewing Company', '12 Old Charlotte Hwy, Asheville, NC 28803', 35.5595, -82.5195, 'brewery', 18),
('Wicked Weed Brewing', '91 Biltmore Ave, Asheville, NC 28801', 35.5922, -82.5517, 'brewery', 15),
('New Belgium Brewing', '21 Craven St, Asheville, NC 28806', 35.5701, -82.5853, 'brewery', 22),
('Sierra Nevada Brewing', '100 Sierra Nevada Way, Mills River, NC 28759', 35.3897, -82.5667, 'brewery', 8),
('Zillicoah Beer Company', '870 Riverside Dr, Asheville, NC 28801', 35.6112, -82.5789, 'brewery', 10),
('Archetype Brewing', '174 Broadway St, Asheville, NC 28801', 35.6015, -82.5665, 'brewery', 7),
('Bhramari Brewing Company', '101 S Lexington Ave, Asheville, NC 28801', 35.5932, -82.5538, 'brewery', 9),

-- Parks
('Pack Square Park', '80 Court Plaza, Asheville, NC 28801', 35.5951, -82.5515, 'park', 25),
('Carrier Park', '220 Amboy Rd, Asheville, NC 28806', 35.5698, -82.5912, 'park', 14),
('French Broad River Park', '508 Riverview Dr, Asheville, NC 28806', 35.5756, -82.5834, 'park', 11),
('Montford Park', '34 Pearson Dr, Asheville, NC 28801', 35.6089, -82.5612, 'park', 6),

-- Parking Lots / Event Spaces
('S&W Market', '56 Patton Ave, Asheville, NC 28801', 35.5944, -82.5562, 'event_space', 20),
('River Arts District', '175 Clingman Ave, Asheville, NC 28801', 35.5712, -82.5723, 'parking_lot', 16),
('Grove Arcade', '1 Page Ave, Asheville, NC 28801', 35.5968, -82.5521, 'event_space', 13),
('Asheville Mall', '3 S Tunnel Rd, Asheville, NC 28805', 35.5745, -82.5089, 'parking_lot', 5),

-- Other popular spots
('West Asheville', '754 Haywood Rd, Asheville, NC 28806', 35.5781, -82.6012, 'other', 19),
('12 Bones Smokehouse Area', '5 Riverside Dr, Asheville, NC 28801', 35.5723, -82.5745, 'other', 8);

-- Note: Run this after creating a truck owner account to add a sample truck
-- You'll need to replace YOUR_USER_ID with an actual truck owner's profile id

-- To find your user id, run:
-- SELECT id, display_name, role FROM profiles WHERE role = 'truck_owner';

-- Then create a sample truck:
-- INSERT INTO trucks (owner_id, name, cuisine_type, description, recommend_count) VALUES
-- ('YOUR_USER_ID', 'Taco Mundo', 'Mexican', 'Authentic street tacos and burritos made fresh daily', 42);

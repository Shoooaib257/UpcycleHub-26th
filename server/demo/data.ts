export const people = [
  { id: "maya", name: "Maya Iyer", location: "Pune, Maharashtra", bio: "I build furniture from freight timber in a shared workshop in Kothrud. Everything is sanded, oiled and load-tested before it leaves." },
  { id: "tom", name: "Tom D'Souza", location: "Panaji, Goa", bio: "Retired radio engineer. If it had a plug or a shutter once, I can usually get it going again." },
  { id: "priya", name: "Priya Raman", location: "Chennai, Tamil Nadu", bio: "Textiles and tableware. I collect offcuts from two tailors and a hotel laundry." },
];

const listing = (
  photo: string, sellerId: string, title: string, madeFrom: string, category: string, condition: string,
  price: number, ageHours: number, views: number, description: string, status = "active",
) => ({
  photo, sellerId, title, madeFrom, category, condition, price, ageHours, views, description, status,
  location: people.find((p) => p.id === sellerId)!.location,
});

export const listings = [
  listing("table", "maya", "Rolling coffee table", "a shipping pallet", "Furniture", "Excellent", 650000, 5, 132,
    "A heat-treated EUR pallet, taken apart, planed and rebuilt with a closed top. Finished in two coats of hard-wax oil.\n\nThe castors lock. 120 × 70 cm, 38 cm high, about 24 kg. The stamp is still visible on one side."),
  listing("lamp", "tom", "Bottle table lamp", "a wine bottle", "Home Goods", "Like New", 180000, 20, 88,
    "2011 Douro bottle, drilled at the base and fitted with a new cord, switch and B22 socket. The linen shade is second-hand and freshly cleaned.\n\nTakes any bulb up to 40 W. 52 cm tall with the shade."),
  listing("tote", "priya", "Patchwork denim tote", "two pairs of jeans", "Clothing", "New", 90000, 28, 96,
    "Cut from the legs and back panels of two pairs of 501s, lined with cotton shirting. The original back pocket is on the outside and fits a phone.\n\n40 × 38 cm, with a 14 cm base. Machine wash cold."),
  listing("suitcase", "tom", "Suitcase speaker", "a lost suitcase", "Electronics", "Excellent", 750000, 41, 174,
    "1960s fibreboard case bought at an airport lost-luggage sale. Inside is a pair of 5-inch full-range drivers and a 2 × 25 W Bluetooth amplifier.\n\nRuns about 9 hours on the internal battery. Charger included."),
  listing("clock", "maya", "Side B wall clock", "a scratched LP", "Vintage", "New", 70000, 52, 61,
    "A record too scratched to play, with a silent sweep movement. The label is original.\n\n30 cm across. Takes one AA battery, included."),
  listing("ladder", "maya", "Ladder shelf", "a painter's ladder", "Furniture", "Good", 420000, 70, 119,
    "An old decorator's ladder with four oak shelves let into the rungs. I left the paint splashes on.\n\n172 cm tall, 58 cm wide at the base. Leans on the wall and comes with a fixing strap."),
  listing("teacups", "priya", "Teacup candles, set of three", "odd china cups", "Home Goods", "New", 65000, 90, 47,
    "Three cups whose sets were broken long ago, filled with soy wax and a cotton wick. Unscented.\n\nAbout 25 hours each. Wash them out afterwards and use them for tea."),
  listing("camera", "tom", "Zorin 35 mm camera", "a broken camera", "Photography", "Excellent", 550000, 110, 143,
    "Came to me with a jammed shutter and a perished strap. Shutter serviced, light seals replaced, new strap cut from an old belt.\n\nTested with one roll last month. I can send scans."),
  listing("ottoman", "priya", "Rope ottoman", "a car tyre", "Furniture", "Like New", 280000, 130, 72,
    "A worn-out car tyre, scrubbed, capped with plywood and wrapped in 60 metres of sisal. Holds an adult without complaint.\n\n58 cm across, 40 cm high."),
  listing("jars", "tom", "Three-jar pendant light", "preserving jars", "Home Goods", "Excellent", 320000, 160, 105,
    "Three preserving jars on an offcut of floorboard, wired to a single ceiling connection. The drops are adjustable.\n\nTakes B22 bulbs, three filament LEDs included."),
  listing("quilt", "priya", "Wall quilt", "tailor's offcuts", "Vintage", "New", 480000, 190, 58,
    "Thirty-six blocks pieced from shirting, wool and lining a tailor was about to throw out. Hand quilted, with a hanging rod.\n\n95 × 98 cm."),
  listing("stool", "maya", "Striped stool", "snapped skateboards", "Furniture", "New", 450000, 220, 151,
    "Seven snapped decks glued into a block and turned round. The stripes are the dyed plies, not paint.\n\n45 cm high, ash legs.", "sold"),
];

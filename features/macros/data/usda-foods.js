/* Helper, not on class diagram · which USDA food each of PanPan's foods is: profileId → fdc_id in FoodData Central's SR Legacy. tools/import-usda.mjs reads it and writes nutrition-usda.js */

/*
 * PanPan weighs food as you buy it, so these are raw foods. Tins that are eaten with their liquid (chickpeas, kidney beans) are "solids and liquids".
 * Twelve foods have no fair match (UK products, a dish, or a weight with bones) and keep PanPan's estimate in nutrition-sample.js: gnocchi, bacon,
 * biscuits, chicken stir-fry, sausages, crème fraîche, mustard, mascarpone, halloumi, curry paste, garam masala and whole chicken.
 * To add a food: a line here, then run the import again (README.md).
 */
export default {
  'np-chicken-breast': 171077, // Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw
  'np-chicken-diced': 171077, // Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw
  'np-chicken-thighs': 173627, // Chicken, broilers or fryers, dark meat, thigh, meat only, raw
  'np-chicken-mince': 171116, // Chicken, ground, raw
  'np-beef-mince': 174036, // Beef, ground, 80% lean meat / 20% fat, raw
  'np-beef-steak': 168726, // Beef, top sirloin, steak, separable lean and fat, trimmed to 1/8" fat, all grades, raw
  'np-beef-diced': 171206, // Beef, chuck for stew, separable lean and fat, all grades, raw
  'np-pasta-penne': 169736, // Pasta, dry, enriched
  'np-pasta-spaghetti': 169736, // Pasta, dry, enriched
  'np-pasta-fusilli': 169736, // Pasta, dry, enriched
  'np-pasta-lasagne': 169736, // Pasta, dry, enriched
  'np-pasta-macaroni': 169736, // Pasta, dry, enriched
  'np-rice-basmati': 168877, // Rice, white, long-grain, regular, raw, enriched
  'np-rice-risotto': 168879, // Rice, white, medium-grain, raw, enriched
  'np-onion-brown': 170000, // Onions, raw
  'np-onion-red': 170000, // Onions, raw
  'np-onion-spring': 170005, // Onions, spring or scallions (includes tops and bulb), raw
  'np-pepper-red': 170108, // Peppers, sweet, red, raw
  'np-pepper-green': 170427, // Peppers, sweet, green, raw
  'np-pepper-yellow': 169383, // Peppers, sweet, yellow, raw
  'np-potato-baking': 170027, // Potatoes, russet, flesh and skin, raw
  'np-potato-new': 170026, // Potatoes, flesh and skin, raw
  'np-potato-mashing': 170026, // Potatoes, flesh and skin, raw
  'np-tomato-salad': 170457, // Tomatoes, red, ripe, raw, year round average
  'np-tomato-cherry': 170457, // Tomatoes, red, ripe, raw, year round average
  'np-tomato-tinned': 170051, // Tomatoes, red, ripe, canned, packed in tomato juice
  'np-tomato-passata': 170460, // Tomato products, canned, puree, without salt added
  'np-mushroom-button': 169251, // Mushrooms, white, raw
  'np-mushroom-chestnut': 168434, // Mushrooms, brown, italian, or crimini, raw
  'np-mushroom-portobello': 169255, // Mushrooms, portabella, raw
  'np-cheese-cheddar': 173414, // Cheese, cheddar
  'np-cheese-mozzarella': 170845, // Cheese, mozzarella, whole milk
  'np-cheese-parmesan': 170848, // Cheese, parmesan, hard
  'np-cheese-feta': 173420, // Cheese, feta
  'np-cheese-cream-cheese': 173418, // Cheese, cream
  'np-milk': 171267, // Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D
  'np-eggs': 171287, // Egg, whole, raw, fresh
  'np-butter': 173410, // Butter, salted
  'np-juice': 169100, // Orange juice, chilled, includes from concentrate
  'np-yoghurt': 171284, // Yogurt, plain, whole milk
  'np-fish': 171955, // Fish, cod, Atlantic, raw
  'np-broccoli': 170379, // Broccoli, raw
  'np-lettuce': 169247, // Lettuce, cos or romaine, raw
  'np-cucumber': 168409, // Cucumber, with peel, raw
  'np-carrot': 170393, // Carrots, raw
  'np-garlic': 169230, // Garlic, raw
  'np-bread': 174924, // Bread, white, commercially prepared (includes soft bread crumbs)
  'np-avocado': 171705, // Avocados, raw, all commercial varieties
  'np-banana': 173944, // Bananas, raw
  'np-apple': 171688, // Apples, raw, with skin
  'np-lemon': 167746, // Lemons, raw, without peel
  'np-salt': 173468, // Salt, table
  'np-honey': 169640, // Honey
  'np-beans': 175182, // Beans, baked, canned, plain or vegetarian
  'np-flour': 168936, // Wheat flour, white, all-purpose, enriched, unbleached
  'np-sugar': 169655, // Sugars, granulated
  'np-cereal': 174648, // Cereals ready-to-eat, RALSTON Corn Flakes
  'np-grapes': 174683, // Grapes, red or green (European type, such as Thompson seedless), raw
  'np-strawberry': 167762, // Strawberries, raw
  'np-cherries': 171719, // Cherries, sweet, raw
  'np-blueberries': 171711, // Blueberries, raw
  'np-kiwi': 168153, // Kiwifruit, green, raw
  'np-lime': 168155, // Limes, raw
  'np-corn': 169998, // Corn, sweet, yellow, raw
  'np-chilli': 170106, // Peppers, hot chili, red, raw
  'np-aubergine': 169228, // Eggplant, raw
  'np-peas': 170419, // Peas, green, raw
  'np-spinach': 168462, // Spinach, raw
  'np-cauliflower': 169986, // Cauliflower, raw
  'np-celery': 169988, // Celery, raw
  'np-courgette': 169291, // Squash, summer, zucchini, includes skin, raw
  'np-beetroot': 169145, // Beets, raw
  'np-radish': 169276, // Radishes, raw
  'np-ginger': 169231, // Ginger root, raw
  'np-herbs': 170416, // Parsley, fresh
  'np-cabbage': 169975, // Cabbage, raw
  'np-ham': 173864, // Ham, sliced, regular (approximately 11% fat)
  'np-prawns': 175179, // Crustaceans, shrimp, raw
  'np-salmon': 175167, // Fish, salmon, Atlantic, farmed, raw
  'np-tofu': 172475, // Tofu, raw, firm, prepared with calcium sulfate
  'np-cream': 170859, // Cream, fluid, heavy whipping
  'np-ice-cream': 167575, // Ice creams, vanilla
  'np-pizza': 170317, // Pizza, cheese topping, regular crust, frozen, cooked
  'np-orange': 169097, // Oranges, raw, all commercial varieties
  'np-pear': 169118, // Pears, raw
  'np-peach': 169928, // Peaches, yellow, raw
  'np-pineapple': 169124, // Pineapple, raw, all varieties
  'np-watermelon': 167765, // Watermelon, raw
  'np-mango': 169910, // Mangos, raw
  'np-coconut': 170169, // Nuts, coconut meat, raw
  'np-sweet-potato': 168482, // Sweet potato, raw, unprepared
  'np-croissant': 174987, // Croissants, butter
  'np-bagel': 175049, // Bagels, plain, enriched, without calcium propionate (includes onion, poppy, sesame)
  'np-burger-buns': 172796, // Rolls, hamburger or hotdog, plain
  'np-oats': 173904, // Cereals, oats, regular and quick, not fortified, dry
  'np-oil': 171413, // Oil, olive, salad or cooking
  'np-jam': 169641, // Jams and preserves
  'np-ketchup': 168556, // Catsup
  'np-coffee': 171890, // Beverages, coffee, brewed, prepared with tap water
  'np-tea': 173227, // Beverages, tea, black, brewed, prepared with tap water
  'np-chocolate': 167587, // Candies, milk chocolate
  'np-crisps': 169677, // Snacks, potato chips, plain, salted
  'np-noodles': 169731, // Noodles, egg, dry, enriched
  'np-water': 173647, // Beverages, water, tap, drinking
  'np-shallot': 170499, // Shallots, raw
  'np-leek': 169246, // Leeks, (bulb and lower leaf-portion), raw
  'np-asparagus': 168389, // Asparagus, raw
  'np-kale': 168421, // Kale, raw
  'np-green-beans': 169961, // Beans, snap, green, raw
  'np-butternut-squash': 169295, // Squash, winter, butternut, raw
  'np-parsnip': 170417, // Parsnips, raw
  'np-parsley': 170416, // Parsley, fresh
  'np-coriander': 169997, // Coriander (cilantro) leaves, raw
  'np-basil': 172232, // Basil, fresh
  'np-mint': 173475, // Spearmint, fresh
  'np-thyme': 173470, // Thyme, fresh
  'np-rosemary': 173473, // Rosemary, fresh
  'np-raspberries': 167755, // Raspberries, raw
  'np-plum': 169949, // Plums, raw
  'np-olives': 169096, // Olives, pickled, canned or bottled, green
  'np-pork-chops': 168238, // Pork, fresh, loin, center loin (chops), bone-in, separable lean and fat, raw
  'np-pork-mince': 167902, // Pork, fresh, ground, raw
  'np-pork-diced': 167845, // Pork, fresh, shoulder, whole, separable lean only, raw
  'np-lamb-chops': 172551, // Lamb, loin, separable lean and fat, trimmed to 1/8" fat, choice, raw
  'np-lamb-mince': 174370, // Lamb, ground, raw
  'np-lamb-diced': 172508, // Lamb, cubed for stew or kabob (leg and shoulder), separable lean only, trimmed to 1/4" fat, raw
  'np-turkey-mince': 171505, // Turkey, Ground, raw
  'np-turkey-breast': 174515, // Turkey, retail parts, breast, meat only, raw
  'np-tortilla': 167535, // Tortillas, ready-to-bake or -fry, flour, shelf stable
  'np-stock-vegetable': 171583, // Soup, vegetable broth, ready to serve
  'np-stock-chicken': 174536, // Soup, chicken broth, ready-to-serve
  'np-stock-beef': 171538, // Soup, beef broth or bouillon canned, ready-to-serve
  'np-stock-fish': 172885, // Soup, stock, fish, home-prepared
  'np-black-pepper': 170931, // Spices, pepper, black
  'np-white-pepper': 170933, // Spices, pepper, white
  'np-onion-powder': 171327, // Spices, onion powder
  'np-garlic-powder': 171325, // Spices, garlic powder
  'np-paprika': 171329, // Spices, paprika
  'np-cumin': 170923, // Spices, cumin seed
  'np-ground-coriander': 170922, // Spices, coriander seed
  'np-turmeric': 172231, // Spices, turmeric, ground
  'np-curry-powder': 170924, // Spices, curry powder
  'np-chilli-powder': 171319, // Spices, chili powder
  'np-cinnamon': 171320, // Spices, cinnamon, ground
  'np-dried-herbs': 171328, // Spices, oregano, dried
  'np-soy-sauce': 174277, // Soy sauce made from soy and wheat (shoyu)
  'np-vinegar': 173469, // Vinegar, cider
  'np-worcestershire-sauce': 171610, // Sauce, worcestershire
  'np-wine-white': 174837, // Alcoholic beverage, wine, table, white
  'np-wine-red': 173190, // Alcoholic beverage, wine, table, red
  'np-maple-syrup': 169661, // Syrups, maple
  'np-vanilla': 173471, // Vanilla extract
  'np-mayonnaise': 171009, // Salad dressing, mayonnaise, regular
  'np-peanut-butter': 174266, // Peanut butter, smooth style, with salt
  'np-tomato-puree': 170459, // Tomato products, canned, paste, without salt added
  'np-coconut-milk': 170173, // Nuts, coconut milk, canned (liquid expressed from grated meat and water)
  'np-chickpeas': 175206, // Chickpeas (garbanzo beans, bengal gram), mature seeds, canned, solids and liquids
  'np-kidney-beans': 175195, // Beans, kidney, red, mature seeds, canned, solids and liquids
  'np-tuna': 171986, // Fish, tuna, light, canned in water, without salt, drained solids
  'np-lentils': 172420, // Lentils, raw
  'np-couscous': 169699, // Couscous, dry
  'np-breadcrumbs': 174928, // Bread, crumbs, dry, grated, plain
  'np-baking-powder': 172803, // Leavening agents, baking powder, double-acting, sodium aluminum sulfate
  'np-cornflour': 169698, // Cornstarch
  'np-cocoa-powder': 169593, // Cocoa, dry powder, unsweetened
  'np-yeast': 175043, // Leavening agents, yeast, baker's, active dry
  'np-almonds': 170567, // Nuts, almonds
  'np-walnuts': 170187, // Nuts, walnuts, english
  'np-cashews': 170162, // Nuts, cashew nuts, raw
  'np-raisins': 168165, // Raisins, dark, seedless
  'np-oyster-sauce': 174529, // Sauce, oyster, ready-to-serve
  'np-fish-sauce': 174531, // Sauce, fish, ready-to-serve
  'np-hoisin-sauce': 172886, // Sauce, hoisin, ready-to-serve
  'np-salsa': 174524, // Sauce, salsa, ready-to-serve
  'np-soured-cream': 171257, // Cream, sour, cultured
  'np-beansprouts': 169957, // Mung beans, mature seeds, sprouted, raw
  'np-gravy-granules': 171565, // Gravy, brown, dry
  'np-stuffing-mix': 174930, // Bread, stuffing, dry mix
  'np-peanuts': 172430, // Peanuts, all types, raw
  'np-sun-dried-tomatoes': 169384, // Tomatoes, sun-dried, packed in oil, drained
};

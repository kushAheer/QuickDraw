import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	connectPracticeDatabase,
	createRandom,
	createSeedingHelpers,
	insertObjects,
	resetAndApplySchema,
	syncSequences,
} from "../seed_utils.js";

const directory = path.dirname(fileURLToPath(import.meta.url));
const NOW = new Date();
const random = createRandom(7);
const { int, pick, chance, sample, weighted, money, addDays, capNow } =
	createSeedingHelpers(random);

const FIRST_NAMES = [
	"Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan",
	"Ananya", "Diya", "Aadhya", "Saanvi", "Pari", "Anika", "Navya", "Mira",
	"Riya", "Neha", "Rahul", "Karan", "Priya", "Sneha", "Vikram", "Meera",
	"Rohan", "Tanvi", "Kabir", "Ira",
];
const LAST_NAMES = [
	"Sharma", "Verma", "Gupta", "Reddy", "Iyer", "Nair", "Patel", "Desai",
	"Khan", "Singh", "Kaur", "Mehta", "Joshi", "Rao", "Das", "Banerjee",
	"Chopra", "Kapoor", "Malhotra", "Shah",
];
const CITIES = [
	["Delhi", "Delhi"], ["Noida", "Uttar Pradesh"], ["Gurugram", "Haryana"],
	["Mumbai", "Maharashtra"], ["Pune", "Maharashtra"], ["Bengaluru", "Karnataka"],
	["Hyderabad", "Telangana"], ["Chennai", "Tamil Nadu"], ["Kolkata", "West Bengal"],
	["Jaipur", "Rajasthan"], ["Lucknow", "Uttar Pradesh"], ["Ahmedabad", "Gujarat"],
];
const TOP_CATEGORIES = [
	"Electronics", "Fashion", "Home & Kitchen", "Beauty", "Sports & Outdoors", "Books",
];
const SUB_CATEGORY_WORDS = [
	"Living", "Essentials", "Pro", "Kids", "Classic", "Studio", "Everyday", "Premium",
];
const PRODUCT_NAMES = [
	"Wireless Headphones", "Cotton Crew T-Shirt", "Ceramic Coffee Mug",
	"Stainless Steel Bottle", "Running Shoes", "Yoga Mat", "Backpack",
	"Desk Lamp", "Bluetooth Speaker", "Smart Watch", "Sunglasses", "Denim Jacket",
	"Leather Wallet", "Kitchen Knife Set", "Non-Stick Frying Pan", "Water Purifier",
	"Face Wash", "Moisturising Cream", "Hair Dryer", "Gaming Mouse",
	"Mechanical Keyboard", "Office Chair", "Bookshelf", "Board Game",
	"Fitness Tracker", "Travel Pillow", "Electric Kettle", "Air Fryer",
	"Phone Case", "Power Bank",
];
const TAGS = [
	"new-arrival", "bestseller", "eco-friendly", "premium", "budget",
	"limited-edition", "handmade", "imported", "organic", "wireless",
	"waterproof", "lightweight", "gift", "trending", "clearance", "festive",
	"durable", "compact", "smart", "vegan", "unisex", "combo", "seasonal", "warranty",
];
const CARRIERS = ["BlueDart", "Delhivery", "DTDC", "Ecom Express", "XpressBees"];
const SIZES = ["S", "M", "L", "XL", "One Size"];
const COLORS = [
	"Black", "White", "Blue", "Red", "Green", "Grey", "Beige", "Navy", "Teal", "Maroon",
];
const RETURN_REASONS = [
	"Defective product", "Wrong item received", "Size does not fit",
	"Not as described", "Changed my mind", "Arrived damaged",
];
const BRAND_WORDS = [
	"Nova", "Zenith", "Aurora", "Vertex", "Lumen", "Kestrel", "Orbit",
	"Mosaic", "Pinnacle", "Cobalt", "Ember", "Fable", "Harbor", "Juniper",
];

const TABLES_WITH_ID = [
	"users", "addresses", "categories", "brands", "sellers", "products",
	"product_variants", "tags", "warehouses", "inventory", "coupons", "carriers",
	"carts", "cart_items", "orders", "order_items", "payments", "shipments",
	"reviews", "return_requests",
];

const personName = () => [pick(FIRST_NAMES), pick(LAST_NAMES)];
const phoneNumber = () => `9${int(100000000, 999999999)}`;

async function main() {
	const { client, database } = await connectPracticeDatabase(
		"ECOMMERCE_DATABASE_URL",
	);
	console.log(`Rebuilding the "${database}" practice database...`);
	await resetAndApplySchema(client, path.join(directory, "schema.sql"));

	const users = Array.from({ length: 200 }, (_, index) => {
		const id = index + 1;
		const [first_name, last_name] = personName();
		return {
			id,
			email: `user${id}@shopnest.test`,
			first_name,
			last_name,
			phone: phoneNumber(),
			role: id <= 3 ? "ADMIN" : id <= 8 ? "SUPPORT" : "CUSTOMER",
			is_active: chance(0.97),
			referred_by_id: id > 20 && chance(0.2) ? int(9, id - 1) : null,
			created_at: addDays(NOW, -int(1, 1095)),
		};
	});
	await insertObjects(client, "users", users);
	const customers = users.filter((user) => user.role === "CUSTOMER");

	const addresses = [];
	for (const user of users) {
		const addressCount = int(1, 3);
		for (let index = 0; index < addressCount; index += 1) {
			const [city, state] = pick(CITIES);
			addresses.push({
				id: addresses.length + 1,
				user_id: user.id,
				type: pick(["HOME", "WORK"]),
				line1: `${int(1, 300)}, ${pick(["Green Park", "Lake View", "MG Road", "Sector 21", "Hill Side"])}`,
				city,
				state,
				postal_code: String(int(110001, 999999)),
				country: "India",
				is_default: index === 0,
			});
		}
	}
	await insertObjects(client, "addresses", addresses);
	const addressesByUser = new Map();
	for (const address of addresses) {
		const list = addressesByUser.get(address.user_id) ?? [];
		list.push(address);
		addressesByUser.set(address.user_id, list);
	}

	const categories = [];
	const leafCategoryIds = [];
	const addCategory = (name, parentId) => {
		const id = categories.length + 1;
		categories.push({ id, parent_id: parentId, name, slug: `category-${id}` });
		return id;
	};
	for (const top of TOP_CATEGORIES) {
		const parentId = addCategory(top, null);
		for (let subIndex = 0; subIndex < 3; subIndex += 1) {
			const subId = addCategory(
				`${top} / ${pick(SUB_CATEGORY_WORDS)}`,
				parentId,
			);
			for (let leafIndex = 0; leafIndex < 3; leafIndex += 1)
				leafCategoryIds.push(addCategory(pick(PRODUCT_NAMES), subId));
		}
	}
	await insertObjects(client, "categories", categories);

	const brands = Array.from({ length: 20 }, (_, index) => ({
		id: index + 1,
		name: `${BRAND_WORDS[index % BRAND_WORDS.length]} ${index + 1}`,
		country: pick(["India", "USA", "Japan", "Germany", "China", "South Korea"]),
	}));
	await insertObjects(client, "brands", brands);

	const sellers = Array.from({ length: 25 }, (_, index) => {
		const id = index + 1;
		return {
			id,
			name: `${pick(BRAND_WORDS)} Traders ${id}`,
			email: `seller${id}@market.test`,
			city: pick(CITIES)[0],
			rating: Math.round(random() * 2.5 * 10) / 10 + 2.5,
			joined_at: addDays(NOW, -int(30, 1800)),
		};
	});
	await insertObjects(client, "sellers", sellers);

	const products = Array.from({ length: 300 }, (_, index) => ({
		id: index + 1,
		seller_id: pick(sellers).id,
		brand_id: pick(brands).id,
		category_id: pick(leafCategoryIds),
		name: pick(PRODUCT_NAMES),
		description: `${pick(PRODUCT_NAMES)} from ${pick(BRAND_WORDS)}, built for everyday use.`,
		base_price: money(199, 59999),
		is_active: chance(0.93),
		created_at: addDays(NOW, -int(1, 1095)),
	}));
	await insertObjects(client, "products", products);

	const variants = [];
	for (const product of products) {
		const variantCount = int(1, 4);
		for (let index = 0; index < variantCount; index += 1) {
			const id = variants.length + 1;
			variants.push({
				id,
				product_id: product.id,
				sku: `SKU-${String(id).padStart(6, "0")}`,
				color: pick(COLORS),
				size: pick(SIZES),
				price: money(product.base_price * 0.9, product.base_price * 1.3),
				weight_grams: int(100, 5000),
			});
		}
	}
	await insertObjects(client, "product_variants", variants);
	const variantById = new Map(variants.map((variant) => [variant.id, variant]));

	const tags = TAGS.map((name, index) => ({ id: index + 1, name }));
	await insertObjects(client, "tags", tags);

	const productTags = [];
	for (const product of products)
		for (const tag of sample(tags, int(1, 4)))
			productTags.push({ product_id: product.id, tag_id: tag.id });
	await insertObjects(client, "product_tags", productTags);

	const warehouses = ["Delhi", "Mumbai", "Bengaluru", "Kolkata", "Hyderabad"].map(
		(city, index) => ({
			id: index + 1,
			name: `${city} Fulfilment Centre`,
			city,
			state: CITIES.find(([name]) => name === city)[1],
		}),
	);
	await insertObjects(client, "warehouses", warehouses);

	const inventory = [];
	for (const variant of variants)
		for (const warehouse of sample(warehouses, int(1, 3)))
			inventory.push({
				id: inventory.length + 1,
				variant_id: variant.id,
				warehouse_id: warehouse.id,
				quantity: int(0, 500),
				reorder_level: 20,
			});
	await insertObjects(client, "inventory", inventory);

	const coupons = Array.from({ length: 15 }, (_, index) => {
		const percent = chance(0.6);
		const valid_from = addDays(NOW, -int(1, 365));
		return {
			id: index + 1,
			code: `OFFER${(index + 1) * 5}`,
			discount_type: percent ? "PERCENT" : "FLAT",
			discount_value: percent ? int(5, 30) : int(100, 1000),
			min_order_amount: int(500, 3000),
			max_uses: int(100, 5000),
			valid_from,
			valid_to: addDays(valid_from, int(30, 400)),
			is_active: chance(0.8),
		};
	});
	await insertObjects(client, "coupons", coupons);

	const carriers = CARRIERS.map((name, index) => ({ id: index + 1, name }));
	await insertObjects(client, "carriers", carriers);

	const orders = [];
	const orderItems = [];
	const payments = [];
	const shipments = [];
	const reviews = [];
	const returnRequests = [];
	const reviewed = new Set();

	for (let id = 1; id <= 1200; id += 1) {
		const user = pick(customers);
		const userAddresses = addressesByUser.get(user.id);
		const shippingAddress = pick(userAddresses);
		const billingAddress = chance(0.7) ? shippingAddress : pick(userAddresses);
		const placed_at = addDays(NOW, -int(0, 540));
		const status = weighted([
			["DELIVERED", 55],
			["SHIPPED", 8],
			["PROCESSING", 6],
			["CONFIRMED", 5],
			["PENDING", 5],
			["CANCELLED", 12],
			["RETURNED", 9],
		]);

		const lines = sample(variants, int(1, 5)).map((variant) => {
			const quantity = int(1, 4);
			const unit_price = variant.price;
			const lineTotal = unit_price * quantity;
			return {
				variant,
				quantity,
				unit_price,
				discount_amount: chance(0.3)
					? Math.round(lineTotal * (0.05 + random() * 0.1) * 100) / 100
					: 0,
			};
		});
		const subtotal =
			Math.round(
				lines.reduce(
					(sum, line) =>
						sum + line.unit_price * line.quantity - line.discount_amount,
					0,
				) * 100,
			) / 100;

		let coupon = null;
		let couponDiscount = 0;
		if (chance(0.25)) {
			const candidate = pick(coupons);
			if (subtotal >= candidate.min_order_amount) {
				coupon = candidate;
				couponDiscount =
					candidate.discount_type === "PERCENT"
						? Math.round(((subtotal * candidate.discount_value) / 100) * 100) / 100
						: Math.min(candidate.discount_value, subtotal);
			}
		}
		const shipping_fee = subtotal >= 999 ? 0 : 49;
		const tax_amount = Math.round((subtotal - couponDiscount) * 0.18 * 100) / 100;
		const total_amount =
			Math.round(
				(subtotal - couponDiscount + shipping_fee + tax_amount) * 100,
			) / 100;

		orders.push({
			id,
			user_id: user.id,
			shipping_address_id: shippingAddress.id,
			billing_address_id: billingAddress.id,
			coupon_id: coupon ? coupon.id : null,
			status,
			subtotal,
			discount_amount: couponDiscount,
			shipping_fee,
			tax_amount,
			total_amount,
			placed_at,
		});

		const items = lines.map((line) => {
			const item = {
				id: orderItems.length + 1,
				order_id: id,
				variant_id: line.variant.id,
				quantity: line.quantity,
				unit_price: line.unit_price,
				discount_amount: line.discount_amount,
			};
			orderItems.push(item);
			return item;
		});

		const method = weighted([
			["UPI", 35],
			["CARD", 30],
			["NET_BANKING", 10],
			["WALLET", 10],
			["COD", 15],
		]);
		let paymentStatus;
		if (status === "CANCELLED")
			paymentStatus = chance(0.5) ? "REFUNDED" : "FAILED";
		else if (status === "RETURNED") paymentStatus = "REFUNDED";
		else if (status === "PENDING") paymentStatus = "PENDING";
		else
			paymentStatus =
				method === "COD" && status !== "DELIVERED" ? "PENDING" : "PAID";
		payments.push({
			id,
			order_id: id,
			method,
			status: paymentStatus,
			amount: total_amount,
			transaction_ref: `TXN-${String(id).padStart(8, "0")}`,
			paid_at:
				paymentStatus === "PAID" || paymentStatus === "REFUNDED"
					? placed_at
					: null,
		});

		if (["SHIPPED", "DELIVERED", "RETURNED"].includes(status)) {
			const shipped_at = capNow(addDays(placed_at, int(1, 2)), NOW);
			shipments.push({
				id: shipments.length + 1,
				order_id: id,
				warehouse_id: pick(warehouses).id,
				carrier_id: pick(carriers).id,
				tracking_number: `TRK${String(id).padStart(9, "0")}`,
				status:
					status === "SHIPPED"
						? pick(["IN_TRANSIT", "OUT_FOR_DELIVERY"])
						: status === "RETURNED"
							? "RETURNED"
							: "DELIVERED",
				shipped_at,
				delivered_at:
					status === "SHIPPED"
						? null
						: capNow(addDays(shipped_at, int(2, 7)), NOW),
			});
		}

		if (status === "DELIVERED")
			for (const item of items) {
				const productId = variantById.get(item.variant_id).product_id;
				const key = `${user.id}-${productId}`;
				if (!chance(0.3) || reviewed.has(key)) continue;
				reviewed.add(key);
				reviews.push({
					id: reviews.length + 1,
					user_id: user.id,
					product_id: productId,
					order_item_id: item.id,
					rating: weighted([
						[5, 40],
						[4, 30],
						[3, 15],
						[2, 8],
						[1, 7],
					]),
					title: pick(["Great value", "Works well", "Could be better", "Loved it", "As described"]),
					body: pick([
						"Exactly what I expected and delivery was quick.",
						"Quality is decent for the price.",
						"Works as advertised, would buy again.",
						"Packaging could be better but the product is fine.",
					]),
					created_at: capNow(addDays(placed_at, int(7, 30)), NOW),
				});
			}

		const addReturn = (item) =>
			returnRequests.push({
				id: returnRequests.length + 1,
				order_item_id: item.id,
				reason: pick(RETURN_REASONS),
				status: weighted([
					["REFUNDED", 55],
					["APPROVED", 20],
					["REQUESTED", 15],
					["REJECTED", 10],
				]),
				refund_amount:
					Math.round(
						(item.unit_price * item.quantity - item.discount_amount) * 100,
					) / 100,
				requested_at: capNow(addDays(placed_at, int(5, 20)), NOW),
			});
		if (status === "RETURNED") addReturn(items[0]);
		else if (status === "DELIVERED")
			for (const item of items) if (chance(0.03)) addReturn(item);
	}

	await insertObjects(client, "orders", orders);
	await insertObjects(client, "order_items", orderItems);
	await insertObjects(client, "payments", payments);
	await insertObjects(client, "shipments", shipments);
	await insertObjects(client, "reviews", reviews);
	await insertObjects(client, "return_requests", returnRequests);

	const wishlistKeys = new Set();
	const wishlists = [];
	while (wishlists.length < 800) {
		const user = pick(customers);
		const product = pick(products);
		const key = `${user.id}-${product.id}`;
		if (wishlistKeys.has(key)) continue;
		wishlistKeys.add(key);
		wishlists.push({
			user_id: user.id,
			product_id: product.id,
			added_at: addDays(NOW, -int(1, 365)),
		});
	}
	await insertObjects(client, "wishlists", wishlists);

	const carts = sample(customers, 100).map((user, index) => ({
		id: index + 1,
		user_id: user.id,
		created_at: addDays(NOW, -int(1, 60)),
	}));
	await insertObjects(client, "carts", carts);

	const cartItems = [];
	for (const cart of carts)
		for (const variant of sample(variants, int(1, 4)))
			cartItems.push({
				id: cartItems.length + 1,
				cart_id: cart.id,
				variant_id: variant.id,
				quantity: int(1, 3),
			});
	await insertObjects(client, "cart_items", cartItems);
	await syncSequences(client, TABLES_WITH_ID);

	console.log(`Done. The "${database}" practice database is ready.`);
	await client.end();
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});

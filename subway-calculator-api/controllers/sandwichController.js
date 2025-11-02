const Store = require('../models/Store');
const PricingPlan = require('../models/PricingPlan');
const { floor } = Math;
const Order = require('../models/Order');

function calculateItemRate(itemName, category, pricingPlanItems, storeDetails, length, extras) {

    const lengthKey = length === 'half' ? 'half_price' : 'full_price';
    const planItem = pricingPlanItems.find(item => item.name === itemName && item.category === category);

    let baseRate = planItem ? planItem[lengthKey] || 0 : 0;
    let finalRate = 0;

    if (!planItem) {
        const categoryItems = pricingPlanItems.filter(item => item.category === category);
        if (categoryItems.length === 0) return 0;

        const totalCategoryRate = categoryItems.reduce((sum, item) => sum + (item[lengthKey] || 0), 0);
        finalRate = Math.round(totalCategoryRate / categoryItems.length);

        return finalRate;
    }

    finalRate = baseRate;

    if (storeDetails.premium_items.includes(itemName)) {
        const premiumCharge = floor(0.20 * baseRate);
        finalRate += premiumCharge;
    }

    const isExtra = extras[category] && extras[category].includes(itemName);
    if (isExtra) {
        finalRate += (planItem.extra_charge || 0);
    }

    return finalRate;
}


exports.calculatePrice = async (req, res) => {
    try {
        if (!req.body) {
            return res.status(400).json({ success: false, message: "Request body is empty." });
        }

        const { store_location, order_date, length, selections, extras = {} } = req.body;
        const pdfEnabled = req.query.pdf === 'true';

        if (!store_location || !order_date || !length || !selections) {
            return res.status(400).json({ success: false, message: "Missing required fields (store_location, order_date, length, selections)." });
        }

        const parsedOrderDate = new Date(order_date);

        const storeDetails = await Store.findOne({ store_location }).lean();
        if (!storeDetails) {
            return res.status(404).json({ success: false, message: "Store location not found" });
        }

        const planQuery = {
            store_location,
            valid_from: { $lte: parsedOrderDate },
            valid_to: { $gte: parsedOrderDate }
        };
        const pricingPlan = await PricingPlan.findOne(planQuery).lean();

        if (!pricingPlan) {
            return res.status(404).json({ success: false, message: "No valid pricing plan found for the date" });
        }

        let total_before_tax = 0;
        const final_items_breakdown = [];

        const allSelections = Object.entries(selections).flatMap(([category, items]) =>
            items.map(name => ({ category, name }))
        );

        for (const { category, name } of allSelections) {

            const rate = calculateItemRate(
                name, category,
                pricingPlan.items,
                storeDetails,
                length,
                extras
            );

            final_items_breakdown.push({ name: name, rate: floor(rate) });
            total_before_tax += rate;
        }

        const tax_percentage = storeDetails.tax_percentage;
        const tax_amount = total_before_tax * (tax_percentage / 100);
        const total_after_tax = total_before_tax + tax_amount;

        let pdf_path = undefined;
        if (pdfEnabled) {
            const timestamp = new Date().getTime();
            pdf_path = `/Users/Downloads/bill_${timestamp}.pdf`;
        }

        const response = {
            success: true,
            store_location,
            currency: storeDetails.currency,
            length,
            items: final_items_breakdown,
            total_before_tax: floor(total_before_tax),
            tax_percentage,
            total_after_tax: parseFloat(total_after_tax.toFixed(2)),
        };

        if (pdf_path) {
            response["pdf_path"] = pdf_path;
        }

        const { v4: uuidv4 } = await import('uuid');

        const order = await Order.create({
            order_id: uuidv4(),
            store_location,
            order_date: parsedOrderDate,
            length,
            items: final_items_breakdown,
            total_before_tax: floor(total_before_tax),
            total_after_tax: parseFloat(total_after_tax.toFixed(2)),
            currency: storeDetails.currency
        });

        response.order_id = order.order_id; // Include in response

        return res.json(response);

    } catch (error) {
        console.error("Calculation Error:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

exports.getRevenueAnalytics = async (req, res) => {
    try {
        const { start_date, end_date, store_location } = req.query;

        // Complex aggregation pipeline
        const analytics = await Order.aggregate([
            // Stage 1: Filter by date and location
            {
                $match: {
                    order_date: {
                        $gte: new Date(start_date),
                        $lte: new Date(end_date)
                    },
                    ...(store_location && { store_location })
                }
            },

            // Stage 2: Group by store and calculate metrics
            {
                $group: {
                    _id: "$store_location",
                    total_orders: { $sum: 1 },
                    total_revenue: { $sum: "$total_after_tax" },
                    avg_order_value: { $avg: "$total_after_tax" },
                    popular_items: { $push: "$items" }
                }
            },

            // Stage 3: Unwind items for popularity analysis
            {
                $unwind: "$popular_items"
            },
            {
                $unwind: "$popular_items"
            },

            // Stage 4: Group by item name to find most ordered
            {
                $group: {
                    _id: {
                        store: "$_id",
                        item: "$popular_items.name"
                    },
                    order_count: { $sum: 1 },
                    store_total_orders: { $first: "$total_orders" },
                    store_revenue: { $first: "$total_revenue" }
                }
            },

            // Stage 5: Sort by popularity
            {
                $sort: { "order_count": -1 }
            },

            // Stage 6: Group back by store with top 5 items
            {
                $group: {
                    _id: "$_id.store",
                    total_orders: { $first: "$store_total_orders" },
                    total_revenue: { $first: "$store_revenue" },
                    top_items: {
                        $push: {
                            name: "$_id.item",
                            times_ordered: "$order_count"
                        }
                    }
                }
            },

            // Stage 7: Limit top items
            {
                $project: {
                    _id: 0,
                    store_location: "$_id",
                    total_orders: 1,
                    total_revenue: { $round: ["$total_revenue", 2] },
                    avg_order_value: {
                        $round: [{ $divide: ["$total_revenue", "$total_orders"] }, 2]
                    },
                    top_5_items: { $slice: ["$top_items", 5] }
                }
            }
        ]);

        res.json({ success: true, analytics });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
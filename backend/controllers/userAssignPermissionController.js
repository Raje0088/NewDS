const { countryModel, stateModel, districtModel, cityModel, pincodeModel } = require("../models/geographyModel")
const { userRegionWisePermissionModel } = require("../models/userPermissionModel")

const getModelByType = (type) => {
    switch (type) {
        case "country":
            return countryModel;
        case "state":
            return stateModel;
        case "district":
            return districtModel;
        case "city":
            return cityModel;
        case "pincode":
            return pincodeModel;
        default:
            throw new Error("Invalid region type");
    }
};

const getParentType = (type) => {
    switch (type) {
        case "pincode":
            return "city";
        case "city":
            return "district";
        case "district":
            return "state";
        case "state":
            return "country";
        case "country":
            return null;
        default:
            return null;
    }
};

const buildPathIdsBatch = async (regions) => {
    const regionMap = {};
    const visited = new Set();

    let queue = regions.map(r => ({ id: r.id, type: r.type }));

    while (queue.length) {
        const nextQueue = {};
        const grouped = {};

        // 🔹 Group by type
        for (let item of queue) {
            if (!grouped[item.type]) grouped[item.type] = [];
            grouped[item.type].push(item.id);
        }

        // 🔹 Batch fetch per type
        for (let type in grouped) {
            const Model = getModelByType(type);

            const docs = await Model.find({
                _id: { $in: grouped[type] }
            }).lean();

            for (let doc of docs) {
                const key = doc._id.toString();
                if (visited.has(key)) continue;

                visited.add(key);

                // 🔥 FIX: correct parent mapping
                let parentId = null;

                if (type === "state") parentId = doc.countryId_db;
                if (type === "district") parentId = doc.stateId_db;
                if (type === "city") parentId = doc.districtId_db;
                if (type === "pincode") parentId = doc.cityId_db;

                regionMap[key] = {
                    _id: doc._id,
                    parentId: parentId ? parentId.toString() : null,
                    type
                };

                // 🔹 Push parent for next level
                if (parentId) {
                    nextQueue[`${getParentType(type)}-${parentId}`] = {
                        id: parentId.toString(),
                        type: getParentType(type)
                    };
                }
            }
        }

        queue = Object.values(nextQueue);
    }

    // 🔹 Build path
    const buildPath = (id) => {
        const path = [];
        let currentId = id?.toString();

        while (currentId && regionMap[currentId]) {
            const current = regionMap[currentId];
            path.unshift(current._id);
            currentId = current.parentId;
        }
        return path;
    };

    return buildPath;
};


const saveRegionPermissions = async (req, res) => {
    try {
        const payload = req.body;
        const userIdToDelete = payload[0]?.userId;
        const productIds = payload.map(p => p.productId);

        await userRegionWisePermissionModel.deleteMany({
            userId_db: userIdToDelete, 
            productId_db: { $in: productIds }
        });
        for (let item of payload) {
            const { userId, productId, regions, actions } = item;

            const uniqueRegions = Array.from(
                new Map(regions.map(r => [`${r.type}-${r.id}`, r])).values()
            );
            // const normalized = normalizedRegions(uniqueRegions);


            const buildPath = await buildPathIdsBatch(uniqueRegions);

            const docs = uniqueRegions.map((r) => {
                const path = buildPath(r.id);
                return {
                    userId_db: userId,
                    productId_db: productId,
                    regionType_db: r.type,
                    regionId_db: r.id,
                    pathIds_db: path,
                    actions_db: actions,
                };
            });

            await userRegionWisePermissionModel.insertMany(docs);
        }
        res.json({ success: true });
    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}

module.exports = { saveRegionPermissions }
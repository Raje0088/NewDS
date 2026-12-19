

const mongoose = require("mongoose");

const userRegionWisePermissionSchema = new mongoose.Schema({
  userId_db: String,
  productId_db: mongoose.Schema.Types.ObjectId,
  productName_db: String,
  regionType_db: {
    type: String,
    enum: ["country", "state", "district", "city", "pincode"]
  },
  regionId_db: {
    type: mongoose.Schema.Types.ObjectId,
  },
  actions_db: {
    view: { type: Boolean, default: false },
    update: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
  },
  pathIds_db: [
    mongoose.Schema.Types.ObjectId
  ]

}, { timestamps: true });

userRegionWisePermissionSchema.index({
  userId_db: 1,
  productId_db: 1,
  regionId_db: 1
});

const userRegionWisePermissionModel = mongoose.model("userRegionWisePermissionModel", userRegionWisePermissionSchema);

module.exports = { userRegionWisePermissionModel }
const mongoose = require("mongoose");

const countrySchema = new mongoose.Schema({
    country_db: { type: String, required: true },
}, { timestamps: true })

const stateSchema = new mongoose.Schema({
    countryId_db: { type: mongoose.Schema.Types.ObjectId, ref: "countryModel", required: true },
    stateName_db: String,
    stateCode_db: String,
    lat_db: { type: Number },
    lon_db: { type: Number },
})

const districtSchema = new mongoose.Schema({
    stateId_db: { type: mongoose.Schema.Types.ObjectId, ref: "stateModel", required: true },
    districtName_db: String,
    districtCode_db: String,
    lat_db: { type: Number },
    lon_db: { type: Number },
})
const citySchema = new mongoose.Schema({
    districtId_db: { type: mongoose.Schema.Types.ObjectId, ref: "districtModel", required: true },
    cityName_db: String,
    lat_db: { type: String },
    lon_db: { type: String },
})

const pincodeSchema = new mongoose.Schema({
    cityId_db: { type: mongoose.Schema.Types.ObjectId, ref: "cityModel", required: true },
    pincode_db: { type: String },
})

stateSchema.index({ countryId_db: 1 })
districtSchema.index({ stateId_db: 1 })
citySchema.index({ districtId_db: 1 })
pincodeSchema.index({ pincode_db: 1 })

const countryModel = mongoose.model("countryModel", countrySchema)
const stateModel = mongoose.model("stateModel", stateSchema)
const districtModel = mongoose.model("districtModel", districtSchema)
const cityModel = mongoose.model("cityModel", citySchema)
const pincodeModel = mongoose.model("npincodeModel", pincodeSchema)

module.exports = { countryModel, stateModel, districtModel, cityModel, pincodeModel }
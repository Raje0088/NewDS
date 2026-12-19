const { countryModel, stateModel, districtModel, cityModel, pincodeModel } = require("../models/geographyModel")
const path = require("path")

const importRegionExcelSheet = async (req, res) => {
    try {
        const filePath = path.join(__dirname, "../region.json");
        const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));

        for (const row of data) {
            //country
            let country = await countryModel.findOne({ country_db: row.country })
            if (!country) {
                country = await countryModel.create({ country_db: row.country })
            }

            //state
            let state = await stateModel.findOne({ stateName_db: row.state, countryId_db: country._id })
            if (!state) {
                state = await stateModel.create({ countryId_db: country._id, stateName: row.state })
            }

            //district
            let district = await districtModel.findOne({ districtName_db: row.district, stateId_db: state._id })
            if (!district) {
                district = await districtModel.create({ districtName_db: row.district, stateId_db: state._id })
            }

            //city
            let city = await cityModel.findOne({ cityName_db: row.city, districtId_db: district._id })
            if (!city) {
                city = await cityModel.create({ cityName_db: row.city, districtId_db: district._id, lat_db: row.latitude, lon_db: row.longitude })
            }

            //pincode
            let existingPincode = await pincodeModel.findOne({ pincode_db: row.pincode, cityId_db: city._id })
            if (!existingPincode) {
                await pincodeModel.create({ cityId_db: city._id, pincode_db: row.pincode })
            }
        }
        res.status(200).json({ message: "JSON imported successfully" });
    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}

// const fetchRegionTopToBottom = async(req,res)=>{
//     try{
//         const { countryId, stateId, districtId, cityId} = req.query;
//         console.log("region->",req.query)
//         let desh,rajya, jilha, shahar,pin;
//         if(!countryId && !stateId && !districtId && !cityId){
//              desh = await countryModel.find().select("_id country_db")
//             return res.json({countryList:desh})
//         }
//         if(countryId && !stateId){
//              rajya = await stateModel.find({countryId_db:countryId})
//             return res.json({stateList:rajya})
//         }
//         if(stateId && !districtId){
//             jilha = await districtModel.find({stateId_db:stateId})
//             return res.json({districtList:jilha})
//         }
//         if(districtId && !cityId){
//             shahar = await cityModel.find({districtId_db:districtId})
//             return res.json({cityList:shahar})
//         }
//         if(cityId){
//             pin = await pincodeModel.find({cityId_db:cityId})
//             return res.json({pincodeList:pin})
//         }

//     }catch(err){
//         console.log("internal error",err)
//         res.status(500).json({message:"internal error", err:err.message})
//     }
// }
const fetchRegionTopToBottomCountry = async (req, res) => {
    try {
        const desh = await countryModel.find().select("_id country_db").sort({ country_db: 1 })
        return res.status(200).json({ countryList: desh })
    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}
const fetchRegionTopToBottomState = async (req, res) => {
    try {
        const { countryIds } = req.body;
        const rajya = await stateModel.find({ countryId_db: { $in: countryIds } }).sort({ stateName_db: 1 })
        return res.status(200).json({ stateList: rajya })

    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}
const fetchRegionTopToBottomDistrict = async (req, res) => {
    try {
        const { stateIds } = req.body;
        const jilha = await districtModel.find({ stateId_db: { $in: stateIds } }).sort({ districtName_db: 1 })
        return res.status(200).json({ districtList: jilha })
    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}
const fetchRegionTopToBottomCity = async (req, res) => {
    try {
        const { districtIds } = req.body;
        const shahar = await cityModel.find({ districtId_db: { $in: districtIds } }).sort({ cityName_db: 1 })
        return res.status(200).json({ cityList: shahar })

    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}
const fetchRegionTopToBottomPincode = async (req, res) => {
    try {
        const { cityIds } = req.body;
        const pin = await pincodeModel.find({ cityId_db: { $in: cityIds } }).sort({ pincode_db: 1 })
        return res.status(200).json({ pincodeList: pin })

    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}


const createNewRegion = async (req, res) => {
    try {
        const { country, countryId, state, stateId, district, districtId, city, cityId, pincode, pincodeId } = req.body;

        let countryResult, stateResult, districtResult, cityResult, pincodeResult;


        if (countryId) {
            countryResult = await countryModel.findById(countryId);
        }
        if (!countryResult) {
            countryResult = await countryModel.findOne({ country_db: country.trim().toUpperCase() })
        }
        if (!countryResult) {
            countryResult = await countryModel.create({ country_db: country.trim().toUpperCase() })
        }

        if (stateId) {
            stateResult = await stateModel.findById(stateId)
        }
        if (!stateResult) {
            stateResult = await stateModel.findOne({ stateName_db: state.trim().toUpperCase(), countryId_db: countryResult._id })
        }
        if (!stateResult) {
            stateResult = await stateModel.create({ countryId_db: countryResult._id, stateName_db: state.trim().toUpperCase() })
        }

        if (districtId) {
            districtResult = await districtModel.findById(districtId)
        }
        if (!districtResult) {
            districtResult = await districtModel.findOne({ districtName_db: district.trim().toUpperCase(), stateId_db: stateResult._id })
        }
        if (!districtResult) {
            districtResult = await districtModel.create({ stateId_db: stateResult._id, districtName_db: district.trim().toUpperCase() })
        }

        if (cityId) {
            cityResult = await cityModel.findById(cityId)
        }
        if (!cityResult) {
            cityResult = await cityModel.findOne({ cityName_db: city.trim().toUpperCase(), districtId_db: districtResult._id })
        }
        if (!cityResult) {
            cityResult = await cityModel.create({ districtId_db: districtResult._id, cityName_db: city.trim().toUpperCase() })
        }

        if (pincodeId) {
            pincodeResult = await pincodeModel.findById(pincodeId);
        }

        if (!pincodeResult) {
            pincodeResult = await pincodeModel.findOne({
                pincode_db: pincode,
                cityId_db: cityResult._id
            });
        }

        if (!pincodeResult) {
            pincodeResult = await pincodeModel.create({
                cityId_db: cityResult._id,
                pincode_db: pincode
            });
        }

        res.status(200).json({ message: "New Region added successfully" })
        console.log("New Region added successfully")
    } catch (err) {
        console.log("internal error", err);
        res.status(500).json({ message: "internal error", err: err.message })
    }
}

const checkPincode = async (req, res) => {
    try {
        const { pincode } = req.query;
        const result = await pincodeModel.findOne({
            pincode_db: pincode.trim(),
        });

        res.json({ exists: !!result });
    } catch (err) {
        console.log("internal error", err);
        res.status(500).json({ message: "internal error", err: err.message })
    }
};

const updateRegion = async (req, res) => {
    try {
        const { countryId, country, stateId, state, districtId, district, cityId, city, pincodeId, pincode } = req.body;
        if (countryId) {
            let countryResult = await countryModel.findById(countryId)
            if (!countryResult) {
                return res.status(404).json({ message: "Country not found" });
            }
            countryResult.country_db = country !== "" ? country : countryResult.country_db

            await countryResult.save();
        } 
        if (stateId) {
            let stateResult = await stateModel.findById(stateId)
            if (!stateResult) {
                return res.status(404).json({ message: "State not found" });
            }
            stateResult.stateName_db = state !== "" ? state : stateResult.stateName_db
            await stateResult.save()
        }
        if (districtId) {
            let districtResult = await districtModel.findById(districtId)
            if (!districtResult) {
                return res.status(404).json({ message: "District not found" });
            }
            districtResult.districtName_db = district !== "" ? district : districtResult.districtName_db;
            await districtResult.save()
        }
        if (cityId) {
            let cityResult = await cityModel.findById(cityId)
            if (!cityResult) {
                return res.status(404).json({ message: "City not found" });
            }
            cityResult.cityName_db = city !== "" ? city : cityResult.cityName_db;
            await cityResult.save()
        }
        if (pincodeId) {
            let pincodeResult = await pincodeModel.findById(pincodeId)
            if (!pincodeResult) {
                return res.status(404).json({ message: "Pincode not found" });
            }
            pincodeResult.pincode_db = pincode !== "" ? pincode : pincodeResult.pincode_db
            await pincodeResult.save()
        }
        res.status(200).json({ message: "Region updated successfully" })
    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })

    }
}



module.exports = {updateRegion, fetchRegionTopToBottomCountry, fetchRegionTopToBottomState, fetchRegionTopToBottomDistrict, fetchRegionTopToBottomCity, fetchRegionTopToBottomPincode, createNewRegion, checkPincode }

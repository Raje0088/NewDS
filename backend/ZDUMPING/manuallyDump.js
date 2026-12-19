const mongoose = require("mongoose");
const connectDB = require("../config/db.js")
const path = require("path");
const fs = require("fs")
const { clientModel } = require("../models/clientModel.js")
const xlsx = require("xlsx");
// const { pinCodeModel } = require("../models/dumpIndiaData.js");
const { countryModel, stateModel, districtModel, cityModel, pincodeModel } = require("../models/geographyModel")
// async function dump(){
//   try{
//         await connectDB(); // connect to the DB

//     // Update all records to add country field if not exists
//     const result = await pinCodeModel.updateMany(
//       { country_db: { $exists: false } },
//       { $set: { country_db: "INDIA" } }
//     );

//     console.log("Country field added to all documents:", result.modifiedCount);
//     console.log("Country field added to all documents");
//   }catch(err){
//     console.log("err",err)
//   }

// }


// dump(); 


async function importData() {
  try {
    await connectDB();
    const jsonData = JSON.parse(fs.readFileSync(path.join(__dirname, "../ZDUMPING/files/Test_list.json"), 'utf-8'));

    const formatData = jsonData.map((item) => ({
      client_id: item.SrNo,
      optical_name_db: item.OpticalName,
      client_name_db: item.ClientName,
      address_db: item.Address,
      district_db: item.District,
      state_db: item.State,
      pincode_db: item.Pincode,
      mobile_1_db: item.Mobile1,
      mobile_2_db: item.Mobile2,
      mobile_3_db: item.Mobile3,
      email_1_db: item.Email1,
      email_2_db: item.Email2,
      followup_db: item.Followup,
    }))

    await clientModel.insertMany(formatData)
    console.log("Data imported successfully.");
    mongoose.disconnect();
  } catch (error) {
    console.error("Import error:", error);
  }
}
// importData()

//Note: MUST THIS FILE RUN FROM ROOT DIR --->COMMAND TO RUN  - node .\ZDUMPING\manuallyDump.js



// const fs = require("fs");

const convertExcelSheettoJSON = () => {
  // read excel file
  const workbook = xlsx.readFile("pincode2.xlsx");
  console.log("started pincode to json")
  // get first sheet
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  // convert to JSON
  const data = xlsx.utils.sheet_to_json(sheet);

  // write JSON file
  fs.writeFileSync("region2.json", JSON.stringify(data, null, 2));

  console.log("Excel converted to JSON successfully!");
}

const importRegionExcelSheet = async (req, res) => {
  try {
    await connectDB(); // connect to the DB

    const filePath = path.join(__dirname, "../region2.json");
    const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    console.log("started dumping....")
    let cnt=1;
    for (const row of data) {
      //country
      console.log("row", cnt++, " ->", row)
      let country = await countryModel.findOne({ country_db: row.country })
      if (!country) {
        country = await countryModel.create({ country_db: row.country })
      }

      //state
      let state = await stateModel.findOne({ stateName_db: row.statename, countryId_db: country._id })
      if (!state) {
        state = await stateModel.create({ countryId_db: country._id, stateName_db: row.statename })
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
    // res.status(200).json({ message: "JSON imported successfully" });
    console.log({ message: "JSON imported successfully" });
  } catch (err) {
    console.log("internal error", err)
    // res.status(500).json({ message: "internal error", err: err.message })
  }
}

// convertExcelSheettoJSON()
importRegionExcelSheet()

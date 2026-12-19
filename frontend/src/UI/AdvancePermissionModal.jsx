import React, { useState, useEffect } from "react";
import styles from "./AdvancePermissionModal.module.css";
import { createPortal } from "react-dom";
import CustomSelect from "../components/CustomSelect";
import axios, { formToJSON } from "axios";
import { base_url } from "../config/config";

const AdvancePermissionModal = ({
  openModal,
  selectAssignProduct,
  onClose,
  onSetPermissionData,
  onGetProductWisePermission,
}) => {
  if (!openModal) return;
  const [formData, setFormData] = useState(
    selectAssignProduct.map((item, idx) => ({
      productId: item.value,
      productName: item.label,
      permission: {
        update_P: false,
        delete_P: false,
        edit_P: false,
        view_P: false,
      },
      region: [],
    })),
  );

  // These are arrays of products — each product has its own selection
  const [selectedCountry, setSelectedCountry] = useState(
    selectAssignProduct.map(() => null),
  );
  const [selectedState, setSelectedState] = useState(
    selectAssignProduct.map(() => []),
  );
  const [selectedDistricts, setSelectedDistricts] = useState(
    selectAssignProduct.map(() => []),
  );
  const [selectedCity, setSelectedCity] = useState(
    selectAssignProduct.map(() => null),
  );
  const [selectedPincode, setSelectedPincode] = useState(
    selectAssignProduct.map(() => []),
  );

  const [countryOptions, setCountryOptions] = useState([]);
  const [stateOptions, setStateOptions] = useState([]);
  const [districtOptions, setDistrictOptions] = useState([]);
  const [cityOptions, setCityOptions] = useState([]);
  const [pincodeOptions, setPincodeOptions] = useState([]);

  const [selectedCountryIds, setSelectedCountryIds] = useState([]);
  const [selectedStateIds, setSelectedStateIds] = useState([]);
  const [selectedDistrictIds, setSelectedDistrictIds] = useState([]);
  const [selectedCityIds, setSelectedCityIds] = useState([]);
  const [selectedPincodeIds, setSelectedPincodeIds] = useState([]);

  useEffect(() => {
    fetchCountry();
  }, []);

  const fetchCountry = async () => {
    const result = await axios.post(`${base_url}/pincode/region/country`, {});
    setCountryOptions(result.data.countryList);
  };
  const fetchState = async (selectedCountryIds, prodIdx) => {
    if (selectedCountryIds.length === 0) return;
    const result = await axios.post(`${base_url}/pincode/region/state`, {
      countryIds: selectedCountryIds.map((t) => t.value),
    });
    setStateOptions(result.data.stateList);
  };
  const fetchDistrict = async (selectedStateIds, prodIdx) => {
    if (!selectedStateIds || selectedStateIds.length === 0) return;
    const result = await axios.post(`${base_url}/pincode/region/district`, {
      stateIds: selectedStateIds.map((t) => t.value),
    });
    setDistrictOptions(result.data.districtList);
  };
  const fetchCity = async (selectedDistrictIds, prodIdx) => {
    if (!selectedDistrictIds || selectedDistrictIds.length === 0) return;
    const result = await axios.post(`${base_url}/pincode/region/city`, {
      districtIds: selectedDistrictIds.map((t) => t.value),
    });
    setCityOptions(result.data.cityList);
  };
  const fetchPincode = async (selectedCityIds, prodIdx) => {
    if (!selectedCityIds || selectedCityIds.length === 0) return;
    const result = await axios.post(`${base_url}/pincode/region/pincode`, {
      cityIds: selectedCityIds.map((t) => t.value),
    });
    setPincodeOptions(result.data.pincodeList);
  };

  const handleSelectedPincode = (option, prodIdx) => {
    const updated = [...selectedPincode];
    updated[prodIdx] = option;
    setSelectedPincode(updated);
  };

  // const handleSaveData = () => {
  //   onSetPermissionData(formData);
  //   onClose();
  // };

  const handleSaveData = async () => {
    try {
      const payload = selectAssignProduct.map((item, idx) => {
        // 🧠 1. Build regions array (only selected ones)
        const regions = [];

        if (selectedCountry[idx]?.length) {
          selectedCountry[idx].forEach((c) => {
            regions.push({
              id: c.value,
              type: "country",
            });
          });
        }

      // ✅ STATE (array)
      if (selectedState[idx]?.length) {
        selectedState[idx].forEach((s) => {
          regions.push({ id: s.value, type: "state" });
        });
      }

      // ✅ DISTRICT (array)
      if (selectedDistricts[idx]?.length) {
        selectedDistricts[idx].forEach((d) => {
          regions.push({ id: d.value, type: "district" });
        });
      }

      // ✅ CITY (array)
      if (selectedCity[idx]?.length) {
        selectedCity[idx].forEach((c) => {
          regions.push({ id: c.value, type: "city" });
        });
      }

      // ✅ PINCODE (array)
      if (selectedPincode[idx]?.length) {
        selectedPincode[idx].forEach((p) => {
          regions.push({ id: p.value, type: "pincode" });
        });
      }


        // 🧠 2. Actions mapping
        const actions = {
          view: !!formData[idx]?.permission?.view_P,
          update: !!formData[idx]?.permission?.update_P,
          delete: !!formData[idx]?.permission?.delete_P,
        };

        return {
          userId: "USER_ID", // 🔁 replace with actual userId
          productId: item.value, // assuming product id is here
          regions,
          actions,
        };
      });

      console.log("FINAL PAYLOAD:", payload);

      // 🚀 API Call
      await axios.post(`${base_url}/users/perm/save`, payload);

      alert("Saved Successfully ✅");
    } catch (error) {
      console.error(error);
      alert("Error saving data ❌");
    }
  };

  const permissionChecked = (e, key, idx) => {
    const updated = [...formData];
    updated[idx].permission[key] = e.target.checked;
    setFormData(updated);
  };
  console.log(selectedCountry,selectedState,selectedPincode)
  return createPortal(
    <div className={styles.overlay}>
      <div className={styles.content}>
        <div className={styles.heading}>
          <h2>Advance Permission</h2>
        </div>
        <div className={styles.body}>
          {selectAssignProduct.map((item, idx) => (
            <div className={styles.bodycontent}>
              <div>
                <h4>
                  Product {idx + 1} : {item.label}
                </h4>
              </div>
              <div>
                <div className={styles.subtitle}>
                  <h4> i. Minor Permission</h4>
                </div>
                <div className={styles["minor-permission"]}>
                  <span className={styles.permission}>
                    <label className="checkbox" htmlFor="">
                      Update
                    </label>
                    <input
                      type="checkbox"
                      checked={!!formData[idx].permission.update_P}
                      onChange={(e) => permissionChecked(e, "update_P", idx)}
                    />
                  </span>

                  {/* <span className={styles.permission}>
                    <label className="checkbox" htmlFor="">
                      Delete
                    </label>
                    <input
                      type="checkbox"
                      checked={!!formData[idx].permission.delete_P}
                      onChange={(e) => permissionChecked(e, "delete_P", idx)}
                    />
                  </span> */}
                  <span className={styles.permission}>
                    <label className="checkbox" htmlFor="">
                      Edit
                    </label>
                    <input
                      type="checkbox"
                      checked={!!formData[idx].permission.edit_P}
                      onChange={(e) => permissionChecked(e, "edit_P", idx)}
                    />
                  </span>
                  <span className={styles.permission}>
                    <label className="checkbox" htmlFor="">
                      View
                    </label>
                    <input
                      type="checkbox"
                      checked={!!formData[idx].permission.view_P}
                      onChange={(e) => permissionChecked(e, "view_P", idx)}
                    />
                  </span>
                </div>
                <div className={styles.subtitle}>
                  <h4> ii. Assign Area</h4>
                </div>
                <div className={styles.area}>
                  <span>
                    <label htmlFor="">Country</label>
                    <CustomSelect
                      options={countryOptions?.map((country) => ({
                        label: country.country_db,
                        value: country._id,
                      }))}
                      onChange={(selectedOption) => {
                        const updated = [...selectedCountry];
                        updated[idx] = selectedOption;
                        setSelectedCountry(updated);
                        fetchState(selectedOption, idx);
                      }}
                      value={""}
                    />
                  </span>
                  <span>
                    <label htmlFor="">State</label>
                    <CustomSelect
                      options={stateOptions?.map((state) => ({
                        label: state.stateName_db,
                        value: state._id,
                      }))}
                      onChange={(selectedOption) => {
                        const updated = [...selectedState];
                        updated[idx] = selectedOption;
                        setSelectedState(updated);
                        fetchDistrict(selectedOption, idx);
                      }}
                      value={selectedState[idx]}
                    />
                  </span>
                  <span>
                    <label htmlFor="">District</label>
                    <CustomSelect
                      options={districtOptions?.map((dist) => ({
                        label: dist.districtName_db,
                        value: dist._id,
                      }))}
                      onChange={(selectedOption) => {
                        const updated = [...selectedDistricts];
                        updated[idx] = selectedOption;
                        setSelectedDistricts(updated);
                        fetchCity(selectedOption, idx);
                      }}
                      value={selectedDistricts[idx]}
                    />
                  </span>
                  <span>
                    <label htmlFor="">City</label>
                    <CustomSelect
                      options={cityOptions?.map((city) => ({
                        label: city.cityName_db,
                        value: city._id,
                      }))}
                      onChange={(selectedOption) => {
                        const updated = [...selectedCity];
                        updated[idx] = selectedOption;
                        setSelectedCity(updated);
                        fetchPincode(selectedOption, idx);
                      }}
                      value={selectedDistricts[idx]}
                    />
                  </span>
                  <span>
                    <label htmlFor="">Pincode</label>
                    <CustomSelect
                      options={pincodeOptions?.map((pin) => ({
                        label: pin.pincode_db,
                        value: pin._id,
                      }))}
                      onChange={(selectedOption) => {
                        handleSelectedPincode(selectedOption, idx);
                      }}
                      value={selectedPincode[idx]}
                    />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className={styles.btndiv}>
          <button
            onClick={() => {
              handleSaveData();
            }}
            className={styles.btnsave}
          >
            Save
          </button>
          <button onClick={onClose} className={styles.btnclose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("extra-request-portal"),
  );
};

export default AdvancePermissionModal;

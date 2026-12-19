const { clientHistoryModel } = require("../models/historyModel")
const { remainderModel } = require("../models/remainderModel")
const cron = require("node-cron")
const { getIO } = require("../socketio/socketInstance");
const agenda = require("../jobs/agenda")
const { getDateAndTime } = require("../utils/getLocalTimeAndDate")



// set Reminder
const startRemainder = async (data) => {
    try {
        const date = new Date().toISOString().split("T")[0]
        let result;
        let shouldEmit = true;

        if (data && data.stage_db && data.product_db && data.time_db && data.expectedDate_db) {
            // for (const stage of stages) {

            await Promise.all(data.stage_db.map(async (stg) => {

                const isExist = await remainderModel.findOne({
                    client_id: data.client_id,
                    product_db: data?.product_db[0]?.label,
                    stage_db: stg.label,
                    date_db: data.expectedDate_db,
                })

                if (isExist) {
                    shouldEmit = false;
                    return console.log("isExist------");
                } else {
                    result = await remainderModel.create({
                        client_id: data.client_id,
                        client_name_db: data.client_name_db || "NA",
                        product_db: data.product_db[0].label || "NA",
                        stage_db: stg.label || "NA",
                        date_db: data.expectedDate_db || "NA", 
                        time_db: data.time_db || "NA",
                        operation_db: "Schedule",
                        database_db: data.database_status_db,
                        status_db: false,
                        userId_db: data.userId_db,
                        taskId_db:data.taskId_db
                    })
                    shouldEmit = true;
                    console.log("remainder create")
                    const [hhStr, mmStr, secStr] = data.time_db.split(":")
                    let hh = parseInt(hhStr)
                    const mm = parseInt(mmStr)
                    const [second, period] = secStr.split(" ")
                    let ss = parseInt(second)

                    if (period === "PM" && hh < 12) {
                        hh = hh + 12
                    }
                    const [year, month, day] = data.expectedDate_db.split("-")
                    const remindAt = new Date(year, month - 1, day, hh, mm, ss)
                    await agenda.schedule(new Date(remindAt), 'send-reminder', {
                        assignTo: data.userId_db,
                        message: `!Alert, This is reminder of  ${data.client_id} for ${stg.label} `
                    })
                }
            }))

        }

        if (data && (data.completion_db.newStage || (data.completion_db.newExpectedDate && data.completion_db.newTime))) {
            if (data.completion_db.status === "Postponed") {
                result = await remainderModel.findOneAndUpdate(
                    {
                        client_id: data.client_id,
                        stage_db: data.completion_db.newStage || "NA",
                        product_db: data.completion_db.receivedProduct || "NA",
                        // date_db: date
                         status_db: false
                    },
                    {
                        $set: {
                            client_id: data.client_id,
                            status_db: false,
                            date_db: data.completion_db.newExpectedDate,
                            time_db: data.completion_db.newTime,
                            operation_db: "Reschedule",
                            userId_db: data.userId_db,
                            taskId_db:data.taskId_db,
                        }
                    },
                    {
                        new: true,
                    }).sort({ _id: -1 })

                if (!data.completion_db.newTime) {
                    console.log("newTime", data.completion_db.newTime)
                    return
                }

                const [hhStr, mmStr, secStr] = data.completion_db.newTime.split(":")
                let hh = parseInt(hhStr)
                const mm = parseInt(mmStr)
                const [second, period] = secStr.split(" ")
                let ss = parseInt(second)

                if (period === "PM" && hh < 12) {
                    hh = hh + 12
                }
                const [year, month, day] = data.completion_db.newExpectedDate.split("-")
                const remindAt = new Date(year, month - 1, day, hh, mm, ss)
                await agenda.schedule(new Date(remindAt), 'send-reminder', {
                    assignTo: data.userId_db,
                    message: `!Reminder alert, Client ${data.client_id} has ${data.completion_db.newStage} `
                })
                  console.log("remainder posponed")
            } else if (data.completion_db.status === "Cancel") {
                result = await remainderModel.findOneAndUpdate(
                    {
                        client_id: data.client_id,
                        stage_db: data.completion_db.newStage,
                        product_db: data.completion_db.receivedProduct,
                        // date_db: date
                        status_db: false
                    },
                    {
                        $set: {
                            client_id: data.client_id,
                            status_db: true,
                            userId_db: data.userId_db,
                            operation_db: "Cancel",
                        }
                    },
                    {
                        new: true,
                    }).sort({ _id: -1 })
            } else if (data.completion_db.status === "Done") {
                result = await remainderModel.findOneAndUpdate(
                    {
                        client_id: data.client_id,
                        stage_db: data.completion_db.newStage,
                        product_db: data.completion_db.receivedProduct,
                        // date_db: date
                        status_db: false
                    },
                    {
                        $set: {
                            status_db: true,
                            userId_db: data.userId_db,
                            operation_db: "Completed",
                        }
                    },
                    {
                        new: true,
                    }).sort({ _id: -1 })
                // console.log(" WE ARE IN DONE REMAINDER===>", result)
            }
        }
        if (!shouldEmit) {
            return;
        }
        // console.log("remainder length", result)
        const io = getIO()
        io.to(`userRoom:${data?.userId_db}`).emit("userRemainder", result);
        io.to("ADMIN").emit("adminReminder", result)
        io.to("SUPERADMIN").emit("superadminReminder", result)
        // console.log("reminder", remainders) 
    } catch (err) {
        console.log("internal error", err)
    }
}

// get reminder follow up, demo, installation, training
const getRemainders = async (req, res) => {
    try {
        const { dateFrom,dateTo,userId, roleType } = req.query; 
        let result;
        if (roleType === "Superadmin" || roleType === "Admin") {
            result = await remainderModel.find({ date_db: {$gte: dateFrom,$lte:dateTo} })
        } else {
            result = await remainderModel.find({ date_db: {$gte: dateFrom,$lte:dateTo} , userId_db: userId })
        }
        res.status(200).json({ message: "status", result })
    } catch (err) {
        console.log('internal error', err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}

const getAllRemainderForAssignTask = async (req, res) => {
    try {

        const { dateFrom, dateTo, page } = req.query;
        console.log("query", req.query)
        const pageNum = parseInt(page) || 1;
        const limit = 100;
        const skip = (pageNum - 1) * limit
        console.log("", req.query)
        const date = new Date().toISOString().split("T")[0]
        let result;

        result = await remainderModel.find({ date_db: { $gte: dateFrom, $lte: dateTo } }).sort({ time_db: -1 }).skip(skip).limit(limit)
        res.status(200).json({
            message: "Remainder Fetch",
            page: Number(page),
            totalCount: result.length,
            limit,
            result,
            db: "Reminder",
        })
        // console.log("remainder", result)
        // if(dateType === "CHOOSE"){
        //     result = await remainderModel.find({date_db:givenDate,status_db:false}).sort({time_db:-1})
        //     res.status(200).json({message:"Remainder Fetch from Choose",result})
        // }else if(dateType === "TODAY"){
        //     result = await remainderModel.find({date_db:date,status_db:false}).sort({time_db:1})
        //     res.status(200).json({message:"Remainder Fetch from Today",result})
        // }else if(dateType === "DAY AFTER TODAY"){
        //     result = await remainderModel.find({date_db:{$gte:date},status_db:false}).sort({time_db:1})
        //     res.status(200).json({message:"Remainder Fetch from after",result,date})
        // }else if(dateType === "DAY BEFORE TODAY"){
        //     result = await remainderModel.find({date_db:{$lte:date},status_db:false}).sort({time_db:-1})
        //     res.status(200).json({message:"Remainder Fetch from before",result})
        // }else if(dateType === "ALL"){
        //     result = await remainderModel.find({status_db:false}).sort({date_db:-1,time_db:-1})
        //     res.status(200).json({message:"Remainder Fetch from all",result})
        // }

    } catch (err) {
        console.log("internal error", err)
        res.status(500).json({ message: "internal error", err: err.message })
    }
}
 


  

module.exports = { startRemainder, getRemainders, getAllRemainderForAssignTask };
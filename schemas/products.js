let mongoose = require('mongoose');
let productSchema = new mongoose.Schema({
    title:{
        type:String,
        unique:[true,"title khong duoc trung"],
        required:[true,"title khong duoc rong"]
    },
    slug:{
        type:String,
        unique:[true,"slug khong duoc trung"],
        required:[true,"slug khong duoc rong"]
    },
    price:{
        type:Number,
        default:0,
        min:[0,"gia khong duoc nho hon 0"],
    },
    description:{
        type:String,
        default:""
    },
    images:{
        type:[String],
        default:["https://i.imgur.com/ZANVnHE.jpeg"]
    },
    category:{
        type:mongoose.Types.ObjectId,
        ref:'category',
        required:true
    }
    ,
    isDeleted:{
        type:Boolean,
        default:false
    }
})

// Auto create inventory when product is created
productSchema.post('save', async function (doc, next) {
    try {
        // require here to avoid circular dependency issues
        let inventoryModel = require('./inventories');
        await inventoryModel.updateOne(
            { product: doc._id },
            {
                $setOnInsert: {
                    product: doc._id,
                    stock: 0,
                    reserved: 0,
                    soldCount: 0,
                },
            },
            { upsert: true }
        );
        next();
    } catch (error) {
        next(error);
    }
});
module.exports = new mongoose.model(
    'product',productSchema
)
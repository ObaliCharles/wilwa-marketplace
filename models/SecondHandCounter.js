import mongoose from "mongoose";

const counterSchema = new mongoose.Schema({ _id: { type: String }, value: { type: Number, default: 0 } }, { collection: "secondHandCounters" });
export default mongoose.models.SecondHandCounter || mongoose.model("SecondHandCounter", counterSchema);


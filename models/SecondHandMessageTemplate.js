import mongoose from "mongoose";
const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, label: { type: String, required: true, maxlength: 100 },
  channel: { type: String, enum: ["CALL", "WHATSAPP", "BOTH"], default: "BOTH" },
  body: { type: String, required: true, maxlength: 2000 }, active: { type: Boolean, default: true },
  updatedBy: { type: String, default: "" },
}, { timestamps: true, collection: "secondHandMessageTemplates" });
export default mongoose.models.SecondHandMessageTemplate || mongoose.model("SecondHandMessageTemplate", schema);


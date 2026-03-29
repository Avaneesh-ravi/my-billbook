require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" })); // Increase limit for logo base64 uploads

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("✅ MongoDB Connected Successfully"))
  .catch(err => console.log("❌ MongoDB Connection Error: ", err));

mongoose.plugin(schema => {
  schema.set("toJSON", {
    virtuals: true,
    transform: (doc, ret) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
    }
  });
});

// Schemas
const ProfileSchema = new mongoose.Schema({
  companyName: String,
  phone: String,
  email: String,
  gstNumber: String,
  panNumber: String,
  address: String,
  ifsc: String,
  accountNo: String,
  bankName: String,
  profilePicture: String
});

const PartySchema = new mongoose.Schema({
  name: String,
  phone: String,
  gstin: String,
  type: String, // 'customer' or 'supplier'
  balance: Number,
  address: String
});

const ItemSchema = new mongoose.Schema({
  name: String,
  hsnCode: String,
  unit: String,
  salePrice: Number,
  purchasePrice: Number,
  tax: Number,
  stock: Number
});

const InvoiceSchema = new mongoose.Schema({
  invoiceNo: String,
  date: String,
  dueDate: String,
  ewayBillNo: String,
  vehicleNo: String,
  partyName: String,
  partyAddress: String,
  lineItems: Array,
  discount: Number,
  total: Number,
  type: String, // 'sale' or 'purchase'
  status: { type: String, default: "unpaid" } // 'paid', 'unpaid', 'partial'
});

const Profile = mongoose.model("Profile", ProfileSchema);
const Party = mongoose.model("Party", PartySchema);
const Item = mongoose.model("Item", ItemSchema);
const Invoice = mongoose.model("Invoice", InvoiceSchema);

// ---- API ROUTES ----

// PROFILE
app.get("/api/profile", async (req, res) => {
  let profile = await Profile.findOne({});
  if (!profile) {
    profile = await Profile.create({ companyName: "BUSINESS NAME", address: "123 Main Street" });
  }
  res.json(profile);
});
app.put("/api/profile", async (req, res) => {
  let profile = await Profile.findOne({});
  if (profile) {
    profile = await Profile.findByIdAndUpdate(profile._id, req.body, { new: true });
  } else {
    profile = await Profile.create(req.body);
  }
  res.json(profile);
});

// PARTIES
app.get("/api/parties", async (req, res) => res.json(await Party.find()));
app.post("/api/parties", async (req, res) => res.json(await Party.create(req.body)));
app.put("/api/parties/:id", async (req, res) => res.json(await Party.findByIdAndUpdate(req.params.id, req.body, { new: true })));
app.delete("/api/parties/:id", async (req, res) => { await Party.findByIdAndDelete(req.params.id); res.json({ success: true }); });

// ITEMS
app.get("/api/items", async (req, res) => res.json(await Item.find()));
app.post("/api/items", async (req, res) => res.json(await Item.create(req.body)));
app.put("/api/items/:id", async (req, res) => res.json(await Item.findByIdAndUpdate(req.params.id, req.body, { new: true })));
app.delete("/api/items/:id", async (req, res) => { await Item.findByIdAndDelete(req.params.id); res.json({ success: true }); });

// INVOICES & PURCHASES
app.get("/api/invoices", async (req, res) => res.json(await Invoice.find().sort({ _id: -1 })));
app.post("/api/invoices", async (req, res) => res.json(await Invoice.create(req.body)));
app.put("/api/invoices/:id", async (req, res) => res.json(await Invoice.findByIdAndUpdate(req.params.id, req.body, { new: true })));
app.delete("/api/invoices/:id", async (req, res) => { await Invoice.findByIdAndDelete(req.params.id); res.json({ success: true }); });

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

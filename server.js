const express = require("express");
const db = require("./configs/db");
const morgan = require("morgan");
const cors = require("cors");
require("dotenv").config();
const helmet = require("helmet");
const http = require("http");
const path = require("path");
const logger = require("./utils/logger");
const { errorHandler, notFound } = require("./middleware/errorHandler");

// --- Database Connection ---
db();

const app = express();

// Serve static files from the images directory
app.use("/images", express.static(path.join(__dirname, "images")));

const corsOptions = {
  origin: ["http://localhost:5173", "http://localhost:3000"],
  credentials: true,
};
app.use(cors(corsOptions));
app.use(helmet());

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(express.json());

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined", { stream: logger.stream }));
}

// --- API Routes ---
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5001;
app.listen(port, () => {
  logger.info(
    ` Server running in ${process.env.NODE_ENV} mode on port ${port}`
  );
});

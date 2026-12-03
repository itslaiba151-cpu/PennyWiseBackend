
const express = require("express");
const dotenv = require("dotenv");
const { GoogleGenAI } = require("@google/genai");

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Check API key
if (!process.env.GEMINI_API_KEY) {
    console.error("ERROR: GEMINI_API_KEY is missing in .env");
    process.exit(1);
}

// Gemini connection
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Home route
app.get("/", (req, res) => {
    res.send("PennyWise AI Backend is Running!");
});

// AI route
app.post("/ask-ai", async (req, res) => {

    try {

        console.log("\n========== NEW AI REQUEST ==========");

        // Receive data from Android
        const { question, income, expenses, balance } = req.body || {};

        console.log("Received Question:", question);
        console.log("Received Income:", income);
        console.log("Received Expenses:", expenses);
        console.log("Received Balance:", balance);

        // Validate question
        if (
            typeof question !== "string" ||
            question.trim() === ""
        ) {
            return res.status(400).json({
                error: "Please enter a valid question."
            });
        }

        // Validate financial data
        function validNumber(value) {
            return (
                value !== null &&
                value !== undefined &&
                value !== "" &&
                Number.isFinite(Number(value))
            );
        }

        if (
            !validNumber(income) ||
            !validNumber(expenses) ||
            !validNumber(balance)
        ) {
            console.log("ERROR: Invalid financial data received.");

            return res.status(400).json({
                error: "Invalid financial data received.",
                received: {
                    income: income,
                    expenses: expenses,
                    balance: balance
                }
            });
        }

        const totalIncome = Number(income);
        const totalExpenses = Number(expenses);
        const remainingBalance = Number(balance);

        console.log("Validated Financial Data:");
        console.log("Income:", totalIncome);
        console.log("Expenses:", totalExpenses);
        console.log("Balance:", remainingBalance);

        // Prepare personalized prompt
        const prompt = `
You are PennyWise, a helpful personal finance assistant.

Here is the user's actual financial data from their Android application:

Total Income: Rs. ${totalIncome}
Total Expenses: Rs. ${totalExpenses}
Remaining Balance: Rs. ${remainingBalance}

User's Question:
${question.trim()}

Instructions:
1. Answer using the financial data provided above.
2. Give simple and practical budgeting suggestions.
3. Use Pakistani Rupees (Rs.).
4. Never invent transactions or financial information.
5. Do not claim to know individual expense categories because only totals are provided.
6. If all financial totals are zero, explain that no totals are recorded yet.
7. Keep the answer clear, friendly and easy to understand.
`;

        console.log("Sending request to Gemini...");

        // Generate AI response
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt
        });

        const answer = response.text;

        if (!answer) {
            throw new Error("Gemini returned an empty response.");
        }

        console.log("Gemini response received successfully.");

        return res.status(200).json({
            answer: answer
        });

    } catch (error) {

        console.error("BACKEND ERROR:", error.message);

        return res.status(500).json({
            error: "AI response could not be generated. Please try again."
        });
    }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {

    console.log("-----------------------------------");
    console.log("PennyWise AI Backend Started");
    console.log("Port:", PORT);
    console.log("Network access enabled.");
    console.log("-----------------------------------");

});

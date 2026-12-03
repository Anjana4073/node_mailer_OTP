import express from 'express';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

import connectDB from './config/db.js';
import OTP from './models/otp.js';
//for config the .env file
dotenv.config();

const app = express();

//middlewares 
app.use(express.json());
app.use(express.static('public'));
//for connect the mongodb
connectDB();

//nodemailer configuration
const transporter = nodemailer.createTransport(
    {
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    }
);


// SEND OTP ROUTE
app.post('/send-otp', async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: 'Email is required'
            });
        }

        // Generate 6 digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Delete previous OTP
        await OTP.deleteMany({ email });

        // Save OTP in MongoDB
        await OTP.create({
            email,
            otp,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000)
        });

        // Send OTP through email
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Your OTP Verification Code',
            html: `
                <h2>Email Verification</h2>
                <p>Your OTP is:</p>
                <h1>${otp}</h1>
                <p>This OTP expires in 5 minutes.</p>
            `
        });

        res.status(200).json({
            message: "OTP sent successfully"
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Failed to send OTP"
        });
    }
});

// Verify OTP
app.post('/verify-otp', async (req, res) => {
    try {
        const { email, otp } = req.body;

        const record = await OTP.findOne({
            email,
            verified: false
        });

        if (!record) {
            return res.status(400).json({
                message: "OTP not found"
            });
        }

        // Check expiry
        if (record.expiresAt < new Date()) {
            await OTP.deleteOne({ _id: record._id });

            return res.status(400).json({
                message: "OTP expired"
            });
        }


//     }
// });


//compare otp
if (record.otp !== otp) {
    return res.status(400).json({
        message: "invalid OTP"
    })
}

record.verified = true;
await record.save();
res.status(200).json({
    message: 'Email verified successfully'
})

}catch (err) {
    console.log(err);
    res.status(500).json({
        message: "otp verification failed"
    })
}
});

app.listen(process.env.PORT, () => {
    console.log(`server running at port http://localhost:${process.env.PORT}`)
})
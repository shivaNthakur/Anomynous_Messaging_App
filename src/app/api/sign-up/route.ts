import dbConnect from "@/lib/dbConnect";
import UserModel from "@/models/User";
import bcrypt from "bcryptjs";
import { sendVerificationEmail } from "@/helpers/sendVerificationEmail";
import { success } from "zod";

export async function POST(request: Request) {
    await dbConnect();
     
    try {
        const { username , email, password } = await request.json();

        const existingVerifiedUserByUsername = await UserModel.findOne({
            username,
            isVerified: true,
        });

        if(existingVerifiedUserByUsername) {
            return Response.json(
                {
                    success: false,
                    message: 'Username is already taken'
                }, 
                { status: 400 }
            );
        }

        const existingUserByEmail =await UserModel.findOne( { email} );
        let verifyCode = Math.floor(100000 + Math.random() *  900000).toString();

        if(existingUserByEmail) {
            if(existingUserByEmail.isVerified) {
                // new add
                return Response.json({
                    success: false,
                    message: 'User already exist with this email'
                }, {status: 400})
            } else {
                const hashedpassword = await bcrypt.hash(password, 10);
                existingUserByEmail.password = hashedpassword;
                existingUserByEmail.verifyCode = verifyCode;
                existingUserByEmail.verifyCodeExpiry = new Date(Date.now() + 3600000);
                await existingUserByEmail.save();

            }
        } else {
            const hashedpassword = await bcrypt.hash(password, 10);
            const expiryDate = new Date();
            expiryDate.setHours(expiryDate.getHours() + 1);

            const newUser = new UserModel({
                username,
                email,
                password: hashedpassword,
                verifyCode,
                verifyCodeExpiry: expiryDate,
                isVerified: false,
                isAcceptingMessages: true,
                messages: []
            });

            await newUser.save();
        }

        // Send Verification Email
        const emailResponse = await sendVerificationEmail(
            email,
            username,
            verifyCode
        );
        if(!emailResponse.success) {
            return Response.json(
                {
                    success: false,
                    message: emailResponse.message,
                },
                { status: 500 }

            );
        }

        return Response.json(
            {
                success: true,
                message: 'User registered successfully. Please verify your account. '
            },
            { status: 201 }
        );
        
    } catch (error) {
        console.error('Error in registering user:', error);
        return Response.json(
            {
                success: false,
                message: 'Error in registering user',
            },
            {status: 500}
        )

    }
}
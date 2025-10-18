import dbConnect from "@/lib/dbConnect";
import UserModel from "@/models/User";
import {success, z} from 'zod';
import { usernameValidation } from "@/schemas/signUpSchema";


const UserNameQuerySchema = z.object({
    username: usernameValidation

})

export async function GET(request:Request) {
    // TODO: use this in all routes
    // if(request.method !== 'GET') {
    //     return Response.json({
    //         success: false,
    //         message: 'Only get Method is allowed'
    //     }, {status: 405})
    // } not needed in new version of NextJS
    await dbConnect()

    try {
        const {searchParams} = new URL(request.url);
        const queryParam = {
            username: searchParams.get('username')
        }
        // validate with zod
        const result = UserNameQuerySchema.safeParse(queryParam)
        console.log(result) // TODO remove
        if(!result.success) {
            const usernameErrors = result.error.format().username?.errors || []
            return Response.json({
                success: false,
                message: usernameErrors?.length > 0 ? usernameErrors.join(', ')
                : 'Invalid query parameters'
            },{status: 400})
        }

        const {username} = result.data

        const existingVerifiedUser = await UserModel.findOne({ username, isVerified: true})

        if(existingVerifiedUser) {
                return Response.json({
                success: false,
                message:"User name is already taken"
            },{status: 400})
        }

         return Response.json({
                success: true,
                message:"User name is unique"
            },{status: 400})
    } catch (error) {
        console.error("Error checking username", error)
        return Response.json
    }
}
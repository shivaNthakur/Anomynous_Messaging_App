import { NextAuthOptions } from "next-auth";
/* 	    •	NextAuthOptions is a TypeScript type    used to define the shape of the authOptions object.
        •	✅ Helps ensure you define all required fields like providers, callbacks, etc.
        •	❌ Without it, you lose IntelliSense and type-checking.
        •	💬 Interview Q: “Why is strong typing important in auth config? 
*/


import CredentialsProvider from "next-auth/providers/credentials";
 /* 	•	This enables custom email/password login.
        •	Used instead of OAuth (Google, GitHub, etc.).
        •	✅ Ideal for first-party apps, admin panels.
        •	❌ Without this, you can’t define custom login logic.  
*/
import bcrypt from "bcryptjs";

import dbConnect from "@/lib/dbConnect";
import UserModel from "@/models/User";



export const authOptions: NextAuthOptions = {
    providers: [
        // TODO: sign-in with google and github.
        CredentialsProvider({
            id: 'credentials',
            name: 'Credentials',
            credentials: {
                 email: { label: 'Email', type: 'text' },
                password: { label: 'Password', type: 'password' },
            },
            async authorize(credentials:any): Promise<any> {
                await dbConnect();
                try {
                    const user = await UserModel.findOne({
                        $or: [
                            {email: credentials.identifier},
                            {username: credentials.identifier},
 // • credentials.identifier = user input field. ❗But your credentials above has only email, not identifier.
// 🔥 This will break unless your frontend sends identifier manually.
                        ],
                    });
                    if(!user) {
                        throw new Error('No user found with this email');
                    }
                    if (!user.isVerified) {
                        throw new Error ('Please verify your account before logging in')
                    }
                    const isPasswordCorrect = await bcrypt.compare(
                        credentials.password,
                        user.password
                    );
                    if(isPasswordCorrect) {
                        return user;
                    } else{
                        throw new Error('Incorrect password');
                    }

                } catch (err: any) {
                    throw new Error(err);
                    
                }
                
            }
        })
    ],
    callbacks: {
 /* 
    •	Called on login and token refresh.
	•	Adds extra fields to token (e.g., _id, username).
	•	These fields are stored in cookies (for stateless auth).
 */       
            async jwt({ token , user }) {
                if (user) {
                    token._id = user._id?.toString();
                    token.isVerified = user.isVerified;
                    token.isAcceptingMessages = user.isAcceptingMessages;
                    token.username = user.username;
                }
                return token;
            },
 /* 
    •	Called when session is created (browser tab load, page refresh).
	•	Assigns token values into session.user.
    •	✅ Now your frontend can use session.user.username for UI personalization.
 */
            async session ({ session, token }) {
                if (token) {
                    session.user._id = token._id;
                    session.user.isVerified = token.isVerified;
                    session.user.isAcceptingMessages = token.isAcceptingMessages;
                    session.user.username = token.username;
                }
                return session;
            }
        
    },
 /* 
    •	Using JWT strategy (token stored client-side).
	•	Alternative is database session storage (more control, more infra).
 */
    session: {
        strategy: 'jwt',
    },
    secret: process.env.NEXTAUTH_SECRET,
    pages: {
        signIn: '/sign-in',
    },
};




/*
    💬 Interview-Level Questions
	1.	❓ Why use jwt session strategy instead of database?
	•	Stateless, scalable, no DB read required
	•	BUT can’t invalidate token mid-lifetime
	2.	❓ What’s the role of the authorize() function?
	•	Authenticate manually in credential login
	•	Must return a user object to succeed
	3.	❓ Difference between session() and jwt() callback?
	•	jwt: modifies token during creation/refresh
	•	session: sends those token values to frontend
	4.	❓ Why should credentials not be validated without hashing?
	•	Hashing ensures passwords aren’t exposed or stored in plaintext (OWASP standard)
*/








/* import CredentialsProvider from "next-auth/providers/credentials";
...
providers: [
  CredentialsProvider({
    // The name to display on the sign in form (e.g. "Sign in with...")
    name: "Credentials",
    // `credentials` is used to generate a form on the sign in page.
    // You can specify which fields should be submitted, by adding keys to the `credentials` object.
    // e.g. domain, username, password, 2FA token, etc.
    // You can pass any HTML attribute to the <input> tag through the object.
    credentials: {
      username: { label: "Username", type: "text", placeholder: "jsmith" },
      password: { label: "Password", type: "password" }
    },
    async authorize(credentials, req) {
      // Add logic here to look up the user from the credentials supplied
      const user = { id: "1", name: "J Smith", email: "jsmith@example.com" }

      if (user) {
        // Any object returned will be saved in `user` property of the JWT
        return user
      } else {
        // If you return null then an error will be displayed advising the user to check their details.
        return null

        // You can also Reject this callback with an Error thus the user will be sent to the error page with the error message as a query parameter
      }
    }
  })
]
... */
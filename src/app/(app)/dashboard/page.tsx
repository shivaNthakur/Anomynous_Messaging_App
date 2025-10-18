'use client';

import { MessageCard } from '@/components/MessageCard';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Message } from '@/models/User';
import { AcceptMessageSchema } from '@/schemas/acceptMessageSchema';
import { ApiResponse } from '@/types/ApiResponse';
import { zodResolver } from '@hookform/resolvers/zod';
import { Separator } from '@radix-ui/react-separator';
import axios, { AxiosError } from 'axios';
import { Loader2, RefreshCcw } from 'lucide-react';
import { User } from 'next-auth';
import { useSession } from 'next-auth/react';
import  { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

function page() {
    // Store array of messages
    const [messages, setMessages] = useState<Message[]>([]);
    // loading state of the messages list refresh, used to show spinner while messages load.
    const [isLoading, setIsLoading] = useState(false);
     // Loading state for the accept messages switch (to disable while network request runs)
    const [isSwitchLoading, setIsSwitchLoading] = useState(false);


    //optimistic UI
    const handleDeleteMessage = (messageId: string) => { // delte the message from list of array of messages from ui side not from backend
        setMessages(messages.filter((message) => { message._id != messageId}));
    }
     // NextAuth session: provides session info and whether user is logged in
     const { data: session } = useSession();

     // react-hook-form setup:
    // - resolver: integrates Zod schema validation with the form
    const form = useForm({
        resolver: zodResolver(AcceptMessageSchema), // AcceptMessageSchema validates the acceptMessages boolean/shape
    });
     
     const { register, watch, setValue} = form;
     const acceptMessages = watch('acceptMessages');

      // fetchAcceptMessages -> fetches server-side setting whether this user accepts messages
    const fetchAcceptMessages = useCallback(async () => {
        setIsSwitchLoading(true); // indicate switch/network is busy
        try {
        // GET request to server endpoint that returns acceptMessages state
        const response = await axios.get<ApiResponse>('/api/accept-messages');
        
        setValue('acceptMessages', response.data.isAcceptingMessages ?? false); // fix a typebug
        } catch (error) {
        
        const axiosError = error as AxiosError<ApiResponse>;
        
        toast('Error',{
            
            description:
            axiosError.response?.data.message ??
            'Failed to fetch message settings',
            
        });
        } finally {
        setIsSwitchLoading(false); // network finished
        }
    }, [setValue, toast]); 

     const fetchMessages = useCallback(
    async (refresh: boolean = false) => {
      setIsLoading(true); // indicate the message list is loading
      setIsSwitchLoading(false); // ensure switch loading false (defensive)
      try {
        // GET endpoint to receive messages array
        const response = await axios.get<ApiResponse>('/api/get-messages');
        // Update local messages state (server should send messages in response.data.messages)
        setMessages(response.data.messages || []);
        // If user explicitly requested refresh, show a success toast
        if (refresh) {
          toast('Refreshed Messages',{
            
            description: 'Showing latest messages',
          });
        }
      } catch (error) {
        const axiosError = error as AxiosError<ApiResponse>;
        // Show destructive toast with error message from server or fallback text
        toast('Error',{
          
          description:
            axiosError.response?.data.message ?? 'Failed to fetch messages',
         
        });
      } finally {
        setIsLoading(false); // done loading messages
        setIsSwitchLoading(false);
      }
    },
    [setIsLoading, setMessages, toast] // dependencies
  );


    /* =====================================================
     useEffect to fetch initial messages and the acceptMessages flag
     - runs when user session becomes available
     ===================================================== */
    useEffect(() => {
        // If not logged in or session not present, do nothing
        if (!session || !session.user) return;

        // fetch messages (initial load)
        fetchMessages();

        // fetch acceptMessages setting and set form field
        fetchAcceptMessages();
        // dependencies include session (so effects re-run when session changes) and fetch functions
    }, [session, setValue, toast, fetchAcceptMessages, fetchMessages]);

    // for toggling or changing the acceptmessage on server side;
    const handleSwitchChange = async () => {
    try {
      // POST the new desired value to the server
      const response = await axios.post<ApiResponse>('/api/accept-messages', {
        acceptMessages: !acceptMessages, // flip the current value
      });
      // Update the form field locally so UI matches server result
      setValue('acceptMessages', !acceptMessages);
      // show a non-destructive toast with server's message
      toast(response.data.message,{
       
        
      });
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      // show destructive toast on error
      toast('Error',{
        
        description:
          axiosError.response?.data.message ??
          'Failed to update message settings',
       
      });
    }
  };


     // If session is not present, render minimal UI (you may redirect to login in real app)
  if (!session || !session.user) {
    return <div></div>; // empty placeholder — avoids accessing session.user when undefined
  }

    const{username} = session.user as User;

        // Build profile URL using the browser window object:
        // - window.location.protocol gives "http:" or "https:"
        // - window.location.host gives host and port (example: localhost:3000)
        // This constructs an absolute link to the user's public profile page.
        const baseUrl = `${window.location.protocol}//${window.location.host}`;
        const profileUrl = `${baseUrl}/u/${username}`;

         const copyToClipboard = () => {
    // navigator.clipboard.writeText is an async browser API to write to system clipboard
    navigator.clipboard.writeText(profileUrl);
    toast('URL Copied!',{
      
      description: 'Profile URL has been copied to clipboard.',
    });
  };



  return (
    
    <div className="w-full max-w-6xl p-6 mx-4 my-8 bg-white rounded md:mx-8 lg:mx-auto">
      {/* Page Title */}
      <h1 className="mb-4 text-4xl font-bold">User Dashboard</h1>

      {/* Section: copy unique link */}
      <div className="mb-4">
        <h2 className="mb-2 text-lg font-semibold">Copy Your Unique Link</h2>{' '}
        <div className="flex items-center">
          {/* Input showing the profile URL (disabled so user can't edit) */}
          <input
            type="text"
            value={profileUrl}
            disabled
            className="w-full p-2 mr-2 input input-bordered"
          />
          {/* Button triggers copyToClipboard on click */}
          <Button onClick={copyToClipboard}>Copy</Button>
        </div>
      </div>

      {/* Section: Accept messages toggle */}
      <div className="mb-4">
        {/* Switch is bound to react-hook-form via {...register('acceptMessages')} */}
        {/* register wires the input into RHF's form state. We also set checked and handle change */}
        <Switch
          {...register('acceptMessages')}
          checked={acceptMessages}
          onCheckedChange={handleSwitchChange}
          disabled={isSwitchLoading} // disable while updating
        />
        <span className="ml-2">
          Accept Messages: {acceptMessages ? 'On' : 'Off'}
        </span>
      </div>
      <Separator />

      {/* Refresh button - triggers fetchMessages(refresh=true) */}
      <Button
        className="mt-4"
        variant="outline"
        onClick={(e) => {
          e.preventDefault(); // prevent default in case this is used inside a form
          fetchMessages(true); // pass true to show "Refreshed Messages" toast after success
        }}
      >
        {/* Show spinner while isLoading, else show refresh icon */}
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <RefreshCcw className="w-4 h-4" />
        )}
      </Button>

      {/* Messages grid */}
      <div className="grid grid-cols-1 gap-6 mt-4 md:grid-cols-2">
        {messages.length > 0 ? (
          // Map each message to a MessageCard component
          messages.map((message, index) => (
            <MessageCard
              key={message._id}
              message={message}
              onMessageDelete={handleDeleteMessage} // pass down handler to allow child to remove message
            />
          ))
        ) : (
          // No messages fallback
          <p>No messages to display.</p>
        )}
      </div>
    </div>


  )
}

export default page
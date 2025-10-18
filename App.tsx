
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleGenAI, Chat } from "@google/genai";
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { Theme, Message, Role } from './types';

const App: React.FC = () => {
  const [theme, setTheme] = useState<Theme>(Theme.DARK);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  
  const chatRef = useRef<Chat | null>(null);

  useEffect(() => {
    const localTheme = localStorage.getItem('theme') as Theme;
    if (localTheme) {
      setTheme(localTheme);
    }
  }, []);

  useEffect(() => {
    if (theme === Theme.DARK) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const initializeChat = useCallback(() => {
    try {
      if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
      }
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      chatRef.current = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: 'You are a helpful assistant. Your responses should be formatted in markdown.',
        },
      });
    } catch (error) {
      console.error("Failed to initialize Gemini chat:", error);
      // You could set an error state here and display it to the user
    }
  }, []);

  useEffect(() => {
    initializeChat();
  }, [initializeChat]);


  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === Theme.LIGHT ? Theme.DARK : Theme.LIGHT));
  };

  const handleSendMessage = async (input: string) => {
    if (!input.trim() || isLoading || !chatRef.current) return;

    setIsLoading(true);
    const userMessage: Message = { role: Role.USER, content: input };
    setMessages(prev => [...prev, userMessage]);

    // Add a placeholder for the model's response
    setMessages(prev => [...prev, { role: Role.MODEL, content: "" }]);

    try {
      const result = await chatRef.current.sendMessageStream({ message: input });

      for await (const chunk of result) {
        const chunkText = chunk.text;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].content += chunkText;
          return newMessages;
        });
      }
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage : Message = {
        role: Role.MODEL,
        content: "Sorry, I encountered an error. Please try again."
      };
      setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = errorMessage;
          return newMessages;
        });
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    initializeChat();
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white dark:bg-gray-800">
      <Sidebar 
        onNewChat={handleNewChat} 
        theme={theme} 
        onToggleTheme={toggleTheme} 
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />
      <div className="flex flex-col flex-1 h-full relative">
        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)} 
          className="absolute top-4 left-4 z-20 md:hidden p-2 rounded-md bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <ChatWindow 
          messages={messages} 
          isLoading={isLoading} 
          onSendMessage={handleSendMessage} 
        />
      </div>
    </div>
  );
};

export default App;

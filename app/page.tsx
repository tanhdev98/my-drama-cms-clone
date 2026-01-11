"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { checkAuth } from './actions';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const verifyAuth = async () => {
      const auth = await checkAuth();
      if (auth) {
        router.push('/dashboard');
      } else {
        router.push('/login');
      }
    };
    verifyAuth();
  }, [router]);

  return (
    <div className="min-h-screen bg-[#0b1120] flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}
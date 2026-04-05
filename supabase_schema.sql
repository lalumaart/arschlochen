-- ARSCHLOCHEN DATABASE SCHEMA

-- 1. PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  age INTEGER,
  pronouns TEXT,
  tags TEXT[] DEFAULT '{}',
  tag_colors TEXT[] DEFAULT '{}',
  bio TEXT,
  vibe TEXT,
  district TEXT,
  verified BOOLEAN DEFAULT false,
  online BOOLEAN DEFAULT false,
  img_gradient_key TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. MESSAGES
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID REFERENCES auth.users(id),
  recipient_id UUID REFERENCES public.profiles(id),
  text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. ENABLE RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 4. POLICIES (Public Read for Profiles, Authenticated for Messages)
CREATE POLICY "Public profiles are viewable by everyone" 
ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Users can send messages" 
ON public.messages FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can see their own messages" 
ON public.messages FOR SELECT USING (auth.uid() = sender_id OR auth.uid()::uuid = recipient_id::uuid);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT WITH CHECK (auth.uid()::uuid = id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE USING (auth.uid()::uuid = id);

-- 5. SWIPES TABLE (Likes / Skips)
CREATE TABLE public.swipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('like', 'skip')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(actor_id, target_id)
);

ALTER TABLE public.swipes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert their own swipes" 
ON public.swipes FOR INSERT WITH CHECK (auth.uid()::uuid = actor_id);

CREATE POLICY "Users can read their own interactions" 
ON public.swipes FOR SELECT USING (auth.uid()::uuid = actor_id OR auth.uid()::uuid = target_id);

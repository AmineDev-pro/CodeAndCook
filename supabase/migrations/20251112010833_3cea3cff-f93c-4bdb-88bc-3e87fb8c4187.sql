-- Create site_settings table for managing website content
CREATE TABLE public.site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  label text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can view settings
CREATE POLICY "Anyone can view site settings"
ON public.site_settings
FOR SELECT
USING (true);

-- Only admins can modify settings
CREATE POLICY "Admins can insert site settings"
ON public.site_settings
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update site settings"
ON public.site_settings
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete site settings"
ON public.site_settings
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_site_settings_updated_at
BEFORE UPDATE ON public.site_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings
INSERT INTO public.site_settings (key, value, label, category) VALUES
('restaurant_name', 'Le Jardin d''Orient', 'Nom du Restaurant', 'general'),
('restaurant_tagline', 'Découvrez les saveurs authentiques du Maroc', 'Slogan Principal', 'general'),
('hero_subtitle', 'Une expérience culinaire unique dans un cadre chaleureux', 'Sous-titre Hero', 'general'),
('why_choose_title', 'Pourquoi Nous Choisir?', 'Titre Section Avantages', 'sections'),
('specialties_title', 'Nos Spécialités', 'Titre Section Spécialités', 'sections'),
('feature1_title', 'Cuisine Authentique', 'Titre Avantage 1', 'features'),
('feature1_description', 'Des recettes traditionnelles transmises de génération en génération', 'Description Avantage 1', 'features'),
('feature2_title', 'Service Rapide', 'Titre Avantage 2', 'features'),
('feature2_description', 'Une équipe dévouée pour vous servir dans les meilleurs délais', 'Description Avantage 2', 'features'),
('feature3_title', 'Ambiance Chaleureuse', 'Titre Avantage 3', 'features'),
('feature3_description', 'Un cadre convivial inspiré des riads marocains', 'Description Avantage 3', 'features'),
('menu_page_title', 'Notre Menu', 'Titre Page Menu', 'pages'),
('reservation_page_title', 'Réserver une Table', 'Titre Page Réservation', 'pages');
-- Add is_featured column to menu_items table
ALTER TABLE public.menu_items 
ADD COLUMN is_featured boolean DEFAULT false;

-- Update existing items to have some featured items
UPDATE public.menu_items 
SET is_featured = true 
WHERE name IN ('Tajine Poulet', 'Couscous Royal', 'Pastilla au Poulet');
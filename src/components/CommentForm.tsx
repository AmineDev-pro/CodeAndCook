import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { z } from "zod";

const commentSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(100, "Le nom est trop long"),
  email: z.string().trim().email("Email invalide").max(255, "L'email est trop long"),
  comment: z.string().trim().min(10, "Le commentaire doit contenir au moins 10 caractères").max(1000, "Le commentaire est trop long"),
  rating: z.number().min(1).max(5)
});

export const CommentForm = ({ onSuccess }: { onSuccess?: () => void }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    comment: "",
    rating: 5,
  });
  const [hoveredRating, setHoveredRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSubmitting(true);
      
      // Validate form data
      const validatedData = commentSchema.parse(formData);

      const { error } = await supabase
        .from('comments')
        .insert([{
          name: validatedData.name,
          email: validatedData.email,
          comment: validatedData.comment,
          rating: validatedData.rating,
          status: 'pending'
        }]);

      if (error) throw error;

      toast.success("Merci pour votre avis! Il sera publié après validation.");
      setFormData({
        name: "",
        email: "",
        comment: "",
        rating: 5,
      });
      
      if (onSuccess) onSuccess();
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        toast.error("Erreur lors de l'envoi du commentaire");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-8 animate-fade-in bg-card/80 backdrop-blur-sm">
      <h3 className="text-2xl font-bold mb-6 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
        Laissez votre Avis
      </h3>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <Label htmlFor="rating" className="text-base mb-3 block">Note *</Label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setFormData({ ...formData, rating: star })}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className="transition-transform hover:scale-110"
              >
                <Star
                  className={`h-8 w-8 ${
                    star <= (hoveredRating || formData.rating)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-300"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="name">Nom *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              maxLength={100}
              placeholder="Votre nom"
            />
          </div>

          <div>
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              maxLength={255}
              placeholder="votre@email.com"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="comment">Commentaire *</Label>
          <Textarea
            id="comment"
            value={formData.comment}
            onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
            required
            maxLength={1000}
            rows={4}
            placeholder="Partagez votre expérience..."
          />
          <p className="text-xs text-muted-foreground mt-1">
            {formData.comment.length}/1000 caractères
          </p>
        </div>

        <Button 
          type="submit" 
          disabled={submitting}
          className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white shadow-lg hover-scale"
          size="lg"
        >
          {submitting ? "Envoi..." : "Envoyer mon Avis"}
        </Button>
      </form>
    </Card>
  );
};

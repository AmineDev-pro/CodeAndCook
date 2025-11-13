import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Star, MessageSquare } from "lucide-react";
import { z } from "zod";

const commentSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(100, "Le nom est trop long"),
  email: z.string().trim().email("Email invalide").max(255, "L'email est trop long"),
  comment: z.string().trim().min(10, "Le commentaire doit contenir au moins 10 caractères").max(500, "Le commentaire est trop long"),
  rating: z.number().min(1).max(5),
});

interface Comment {
  id: string;
  name: string;
  comment: string;
  rating: number;
  created_at: string;
}

export const CommentsSection = () => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    comment: "",
    rating: 5,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchComments();
  }, []);

  const fetchComments = async () => {
    const { data } = await supabase
      .from('comments')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(10);

    if (data) setComments(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validated = commentSchema.parse(formData);
      setSubmitting(true);

      const { error } = await supabase
        .from('comments')
        .insert([{
          name: validated.name,
          email: validated.email,
          comment: validated.comment,
          rating: validated.rating,
          status: 'pending'
        }]);

      if (error) throw error;

      toast.success("Merci pour votre avis! Il sera publié après modération.");
      setFormData({
        name: "",
        email: "",
        comment: "",
        rating: 5,
      });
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

  const renderStars = (rating: number, interactive: boolean = false) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-5 w-5 ${
              star <= rating ? 'fill-primary text-primary' : 'text-muted-foreground'
            } ${interactive ? 'cursor-pointer hover-scale' : ''}`}
            onClick={() => interactive && setFormData({ ...formData, rating: star })}
          />
        ))}
      </div>
    );
  };

  return (
    <section className="py-24 px-4 bg-gradient-to-b from-secondary/30 to-background">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-3 mb-4">
            <MessageSquare className="h-10 w-10 text-primary" />
            <h2 className="text-5xl font-bold">Avis de nos Clients</h2>
          </div>
          <p className="text-xl text-muted-foreground">
            Partagez votre expérience avec nous
          </p>
        </div>

        {/* Comment Form */}
        <Card className="p-8 mb-12 bg-card/80 backdrop-blur-sm shadow-card-hover animate-fade-in">
          <h3 className="text-2xl font-semibold mb-6">Laissez votre avis</h3>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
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
              <Label htmlFor="rating">Note *</Label>
              <div className="mt-2">
                {renderStars(formData.rating, true)}
              </div>
            </div>

            <div>
              <Label htmlFor="comment">Commentaire *</Label>
              <Textarea
                id="comment"
                value={formData.comment}
                onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                required
                maxLength={500}
                rows={4}
                placeholder="Partagez votre expérience..."
              />
              <p className="text-xs text-muted-foreground mt-1">
                {formData.comment.length}/500 caractères
              </p>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full md:w-auto bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white shadow-lg hover-scale"
              size="lg"
            >
              {submitting ? "Envoi en cours..." : "Envoyer mon avis"}
            </Button>
          </form>
        </Card>

        {/* Comments Display */}
        <div className="grid md:grid-cols-2 gap-6">
          {comments.map((comment, index) => (
            <Card
              key={comment.id}
              className="p-6 hover:shadow-card-hover transition-all duration-500 hover:-translate-y-1 animate-fade-in bg-card"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="font-semibold text-lg">{comment.name}</h4>
                  <p className="text-sm text-muted-foreground">
                    {new Date(comment.created_at).toLocaleDateString('fr-FR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
                {renderStars(comment.rating)}
              </div>
              <p className="text-muted-foreground leading-relaxed">{comment.comment}</p>
            </Card>
          ))}
        </div>

        {comments.length === 0 && (
          <Card className="p-12 text-center border-2 border-dashed border-primary/20">
            <MessageSquare className="mx-auto h-16 w-16 text-primary/40 mb-4" />
            <p className="text-muted-foreground text-lg">
              Soyez le premier à laisser un avis!
            </p>
          </Card>
        )}
      </div>
    </section>
  );
};

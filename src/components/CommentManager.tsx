import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { CheckCircle, XCircle, Trash2, Star, Mail } from "lucide-react";

interface Comment {
  id: string;
  name: string;
  email: string;
  comment: string;
  rating: number;
  status: string;
  created_at: string;
}

export const CommentManager = () => {
  const [comments, setComments] = useState<Comment[]>([]);

  useEffect(() => {
    fetchComments();
  }, []);

  const fetchComments = async () => {
    const { data } = await supabase
      .from('comments')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) setComments(data);
  };

  const handleStatusChange = async (id: string, status: string) => {
    const { error } = await supabase
      .from('comments')
      .update({ status })
      .eq('id', id);

    if (error) {
      toast.error("Erreur lors de la mise à jour");
    } else {
      toast.success(
        status === 'approved' ? "Commentaire approuvé!" : "Commentaire rejeté"
      );
      fetchComments();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce commentaire?")) return;

    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error("Erreur lors de la suppression");
    } else {
      toast.success("Commentaire supprimé!");
      fetchComments();
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating ? 'fill-primary text-primary' : 'text-muted-foreground'
            }`}
          />
        ))}
      </div>
    );
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      approved: 'bg-gradient-to-r from-green-500 to-green-600 text-white',
      rejected: 'bg-gradient-to-r from-red-500 to-red-600 text-white',
      pending: 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white',
    };

    const labels = {
      approved: '✓ Approuvé',
      rejected: '✗ Rejeté',
      pending: '⏳ En attente',
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[status as keyof typeof styles]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Gestion des Commentaires
        </h2>
        <p className="text-muted-foreground mt-2 text-lg">
          {comments.length} commentaire{comments.length > 1 ? 's' : ''} au total
        </p>
      </div>

      <div className="grid gap-6">
        {comments.length === 0 ? (
          <Card className="p-12 text-center border-2 border-dashed border-primary/20">
            <p className="text-muted-foreground text-lg">
              Aucun commentaire pour le moment
            </p>
          </Card>
        ) : (
          comments.map((comment, index) => (
            <Card
              key={comment.id}
              className="overflow-hidden hover:shadow-card-hover transition-all duration-500 animate-fade-in border-2 hover:border-primary/20 bg-gradient-to-br from-card to-card/50"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="p-6">
                <div className="flex flex-col lg:flex-row justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3 mb-3">
                      <h3 className="text-xl font-bold">{comment.name}</h3>
                      {getStatusBadge(comment.status)}
                    </div>

                    <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        {comment.email}
                      </div>
                      {renderStars(comment.rating)}
                    </div>

                    <div className="mb-4 p-4 bg-secondary/30 rounded-lg">
                      <p className="text-muted-foreground leading-relaxed">
                        {comment.comment}
                      </p>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Posté le {new Date(comment.created_at).toLocaleDateString('fr-FR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>

                  <div className="flex lg:flex-col gap-2">
                    {comment.status !== 'approved' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(comment.id, 'approved')}
                        className="hover-scale text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200 hover:border-green-300"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approuver
                      </Button>
                    )}
                    {comment.status !== 'rejected' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(comment.id, 'rejected')}
                        className="hover-scale text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200 hover:border-orange-300"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Rejeter
                      </Button>
                    )}
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(comment.id)}
                      className="hover-scale"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Supprimer
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

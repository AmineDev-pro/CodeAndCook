import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Star, CheckCircle, XCircle, Trash2, Mail } from "lucide-react";

interface Comment {
  id: string;
  name: string;
  email: string;
  comment: string;
  rating: number;
  status: string;
  created_at: string;
}

export const CommentsManager = () => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchComments();
  }, []);

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from('comments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error("Erreur lors du chargement");
    } else if (data) {
      setComments(data);
    }
    setLoading(false);
  };

  const handleStatusUpdate = async (id: string, status: 'approved' | 'rejected') => {
    const { error } = await supabase
      .from('comments')
      .update({ status })
      .eq('id', id);

    if (error) {
      toast.error("Erreur lors de la mise à jour");
    } else {
      toast.success(status === 'approved' ? "Commentaire approuvé!" : "Commentaire rejeté");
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

  if (loading) {
    return <div className="text-center py-8">Chargement...</div>;
  }

  const pendingComments = comments.filter(c => c.status === 'pending');
  const approvedComments = comments.filter(c => c.status === 'approved');
  const rejectedComments = comments.filter(c => c.status === 'rejected');

  return (
    <div className="animate-fade-in space-y-8">
      <div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
          Gestion des Commentaires
        </h2>
        <p className="text-muted-foreground">
          {pendingComments.length} en attente • {approvedComments.length} approuvés • {rejectedComments.length} rejetés
        </p>
      </div>

      {/* Pending Comments */}
      {pendingComments.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Badge variant="secondary" className="px-3 py-1">
              {pendingComments.length}
            </Badge>
            En Attente de Validation
          </h3>
          <div className="grid gap-4">
            {pendingComments.map((comment) => (
              <CommentCard 
                key={comment.id} 
                comment={comment}
                onApprove={() => handleStatusUpdate(comment.id, 'approved')}
                onReject={() => handleStatusUpdate(comment.id, 'rejected')}
                onDelete={() => handleDelete(comment.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Approved Comments */}
      {approvedComments.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Badge className="px-3 py-1 bg-green-500">
              {approvedComments.length}
            </Badge>
            Approuvés
          </h3>
          <div className="grid gap-4">
            {approvedComments.map((comment) => (
              <CommentCard 
                key={comment.id} 
                comment={comment}
                onReject={() => handleStatusUpdate(comment.id, 'rejected')}
                onDelete={() => handleDelete(comment.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Rejected Comments */}
      {rejectedComments.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Badge variant="destructive" className="px-3 py-1">
              {rejectedComments.length}
            </Badge>
            Rejetés
          </h3>
          <div className="grid gap-4">
            {rejectedComments.map((comment) => (
              <CommentCard 
                key={comment.id} 
                comment={comment}
                onApprove={() => handleStatusUpdate(comment.id, 'approved')}
                onDelete={() => handleDelete(comment.id)}
              />
            ))}
          </div>
        </div>
      )}

      {comments.length === 0 && (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground text-lg">
            Aucun commentaire pour le moment
          </p>
        </Card>
      )}
    </div>
  );
};

const CommentCard = ({ 
  comment, 
  onApprove, 
  onReject, 
  onDelete 
}: { 
  comment: Comment;
  onApprove?: () => void;
  onReject?: () => void;
  onDelete: () => void;
}) => (
  <Card className="p-6 hover:shadow-card-hover transition-all duration-300">
    <div className="flex flex-col md:flex-row justify-between gap-4">
      <div className="flex-1">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h4 className="font-semibold text-lg">{comment.name}</h4>
            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
              <div className="flex items-center gap-1">
                <Mail className="h-3 w-3" />
                {comment.email}
              </div>
              <span>•</span>
              <span>
                {new Date(comment.created_at).toLocaleDateString('fr-FR')}
              </span>
            </div>
          </div>
          <div className="flex gap-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 ${
                  i < comment.rating
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-gray-300"
                }`}
              />
            ))}
          </div>
        </div>
        <p className="text-muted-foreground leading-relaxed">
          {comment.comment}
        </p>
      </div>
      <div className="flex md:flex-col gap-2">
        {onApprove && (
          <Button
            variant="outline"
            size="sm"
            onClick={onApprove}
            className="hover-scale text-green-600 hover:bg-green-50 border-green-200"
          >
            <CheckCircle className="h-4 w-4 mr-1" />
            Approuver
          </Button>
        )}
        {onReject && (
          <Button
            variant="outline"
            size="sm"
            onClick={onReject}
            className="hover-scale text-orange-600 hover:bg-orange-50 border-orange-200"
          >
            <XCircle className="h-4 w-4 mr-1" />
            Rejeter
          </Button>
        )}
        <Button
          variant="destructive"
          size="sm"
          onClick={onDelete}
          className="hover-scale"
        >
          <Trash2 className="h-4 w-4 mr-1" />
          Supprimer
        </Button>
      </div>
    </div>
  </Card>
);

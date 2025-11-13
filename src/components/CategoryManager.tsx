import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, GripVertical } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface MenuCategory {
  id: string;
  name: string;
  display_order: number;
  is_visible: boolean;
}

export const CategoryManager = () => {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    display_order: 0,
    is_visible: true,
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from('menu_categories')
      .select('*')
      .order('display_order', { ascending: true });

    if (error) {
      toast.error("Erreur lors du chargement");
    } else if (data) {
      setCategories(data);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      display_order: categories.length,
      is_visible: true,
    });
    setEditingCategory(null);
  };

  const handleEdit = (category: MenuCategory) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      display_order: category.display_order,
      is_visible: category.is_visible,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const categoryData = {
      name: formData.name,
      display_order: formData.display_order,
      is_visible: formData.is_visible,
    };

    if (editingCategory) {
      const { error } = await supabase
        .from('menu_categories')
        .update(categoryData)
        .eq('id', editingCategory.id);

      if (error) {
        toast.error("Erreur lors de la modification");
      } else {
        toast.success("Catégorie modifiée avec succès!");
        fetchCategories();
        setDialogOpen(false);
        resetForm();
      }
    } else {
      const { error } = await supabase
        .from('menu_categories')
        .insert([categoryData]);

      if (error) {
        toast.error("Erreur lors de l'ajout");
      } else {
        toast.success("Catégorie ajoutée avec succès!");
        fetchCategories();
        setDialogOpen(false);
        resetForm();
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette catégorie?")) return;

    const { error } = await supabase
      .from('menu_categories')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error("Erreur lors de la suppression");
    } else {
      toast.success("Catégorie supprimée!");
      fetchCategories();
    }
  };

  const toggleVisibility = async (category: MenuCategory) => {
    const { error } = await supabase
      .from('menu_categories')
      .update({ is_visible: !category.is_visible })
      .eq('id', category.id);

    if (error) {
      toast.error("Erreur lors de la mise à jour");
    } else {
      toast.success(category.is_visible ? "Catégorie masquée" : "Catégorie affichée");
      fetchCategories();
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Gestion des Catégories
          </h2>
          <p className="text-muted-foreground mt-1">Organisez les catégories de votre menu</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              onClick={resetForm}
              className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white shadow-lg hover-scale"
              size="lg"
            >
              <Plus className="mr-2 h-5 w-5" />
              Ajouter une Catégorie
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? "Modifier la Catégorie" : "Nouvelle Catégorie"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Nom de la Catégorie *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="Ex: Entrées, Plats Principaux..."
                />
              </div>

              <div>
                <Label htmlFor="display_order">Ordre d'Affichage</Label>
                <Input
                  id="display_order"
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) })}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Les catégories seront affichées dans l'ordre croissant
                </p>
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="is_visible">Visible sur le site</Label>
                <Switch
                  id="is_visible"
                  checked={formData.is_visible}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_visible: checked })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setDialogOpen(false);
                    resetForm();
                  }}
                >
                  Annuler
                </Button>
                <Button type="submit" className="bg-gradient-to-r from-primary to-accent">
                  {editingCategory ? "Modifier" : "Ajouter"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {categories.map((category, index) => (
          <Card 
            key={category.id} 
            className="p-6 hover:shadow-card-hover transition-all duration-300 animate-fade-in bg-card"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1">
                <GripVertical className="h-5 w-5 text-muted-foreground" />
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-semibold">{category.name}</h3>
                    {!category.is_visible && (
                      <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                        Masqué
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Ordre: {category.display_order}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleVisibility(category)}
                  className="hover-scale"
                >
                  {category.is_visible ? "Masquer" : "Afficher"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEdit(category)}
                  className="hover-scale"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(category.id)}
                  className="hover-scale"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {categories.length === 0 && (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground text-lg">
            Aucune catégorie pour le moment. Commencez par en ajouter une!
          </p>
        </Card>
      )}
    </div>
  );
};

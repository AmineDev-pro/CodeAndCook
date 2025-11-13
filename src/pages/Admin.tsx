import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, LogOut, Home, CheckCircle, XCircle, Calendar, Clock, Users, Mail, Phone, Database, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CategoryManager } from "@/components/CategoryManager";
import { CommentsManager } from "@/components/CommentsManager";
import tajineImage from "@/assets/tajine-poulet.jpg";
import couscousImage from "@/assets/couscous-royal.jpg";
import pastillaImage from "@/assets/pastilla.jpg";
import hariraImage from "@/assets/harira.jpg";
import theImage from "@/assets/the-menthe.jpg";
import gazellImage from "@/assets/cornes-gazelle.jpg";

const menuImages: Record<string, string> = {
  'Tajine Poulet': tajineImage,
  'Couscous Royal': couscousImage,
  'Pastilla au Poulet': pastillaImage,
  'Harira': hariraImage,
  'Thé à la Menthe': theImage,
  'Cornes de Gazelle': gazellImage,
};
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
}

interface Reservation {
  id: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  special_requests: string | null;
  status: string;
  created_at: string;
}

interface SiteSetting {
  id: string;
  key: string;
  value: string;
  label: string;
  category: string;
}

interface MenuCategory {
  id: string;
  name: string;
  display_order: number;
  is_visible: boolean;
}

const Admin = () => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSetting[]>([]);
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>([]);
  const [editingSettings, setEditingSettings] = useState<Record<string, string>>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "Plats Principaux",
    image_url: "",
    is_available: true,
    is_featured: false,
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    checkAdminAccess();
    fetchMenuItems();
    fetchReservations();
    fetchSiteSettings();
    fetchMenuCategories();
  }, []);

  const checkAdminAccess = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/auth");
      return;
    }

    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', session.user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (!roles) {
      toast.error("Accès non autorisé. Seuls les administrateurs peuvent accéder à cette page.");
      navigate("/");
      return;
    }

    setIsAdmin(true);
    setLoading(false);
  };

  const fetchMenuItems = async () => {
    const { data } = await supabase
      .from('menu_items')
      .select('*')
      .order('category', { ascending: true });
    
    if (data) setMenuItems(data);
  };

  const fetchReservations = async () => {
    const { data } = await (supabase as any)
      .from('reservations')
      .select('*')
      .order('date', { ascending: false })
      .order('time', { ascending: false });
    
    if (data) setReservations(data);
  };

  const fetchSiteSettings = async () => {
    const { data } = await supabase
      .from('site_settings')
      .select('*')
      .order('category', { ascending: true })
      .order('label', { ascending: true });
    
    if (data) {
      setSiteSettings(data);
      const settingsMap: Record<string, string> = {};
      data.forEach(setting => {
        settingsMap[setting.key] = setting.value;
      });
      setEditingSettings(settingsMap);
    }
  };

  const fetchMenuCategories = async () => {
    const { data } = await supabase
      .from('menu_categories')
      .select('*')
      .order('display_order', { ascending: true });
    
    if (data) setMenuCategories(data);
  };

  const handleUpdateSettings = async () => {
    try {
      const updates = Object.entries(editingSettings).map(([key, value]) => ({
        key,
        value,
      }));

      for (const update of updates) {
        await supabase
          .from('site_settings')
          .update({ value: update.value })
          .eq('key', update.key);
      }

      toast.success("Paramètres mis à jour avec succès!");
      fetchSiteSettings();
    } catch (error) {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const handleReservationStatus = async (id: string, status: 'confirmed' | 'cancelled') => {
    const { error } = await (supabase as any)
      .from('reservations')
      .update({ status })
      .eq('id', id);

    if (error) {
      toast.error("Erreur lors de la mise à jour");
    } else {
      toast.success(status === 'confirmed' ? "Réservation confirmée!" : "Réservation annulée");
      fetchReservations();
    }
  };

  const handleDeleteReservation = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette réservation?")) return;

    const { error } = await (supabase as any)
      .from('reservations')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error("Erreur lors de la suppression");
    } else {
      toast.success("Réservation supprimée!");
      fetchReservations();
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
    toast.success("Déconnexion réussie");
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: "",
      category: "Plats Principaux",
      image_url: "",
      is_available: true,
      is_featured: false,
    });
    setEditingItem(null);
    setImageFile(null);
  };

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || "",
      price: item.price.toString(),
      category: item.category,
      image_url: item.image_url || "",
      is_available: item.is_available,
      is_featured: item.is_featured,
    });
    setImageFile(null);
    setDialogOpen(true);
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      setUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `items/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('menu-images')
        .upload(filePath, file);

      if (uploadError) {
        console.error('Upload error:', uploadError);
        toast.error("Erreur lors de l'upload de l'image");
        return null;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('menu-images')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error("Erreur lors de l'upload");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let imageUrl = formData.image_url;

    // Upload image if a file is selected
    if (imageFile) {
      const uploadedUrl = await uploadImage(imageFile);
      if (uploadedUrl) {
        imageUrl = uploadedUrl;
      } else {
        return; // Stop if image upload failed
      }
    }

    const itemData = {
      name: formData.name,
      description: formData.description,
      price: parseFloat(formData.price),
      category: formData.category,
      image_url: imageUrl || null,
      is_available: formData.is_available,
      is_featured: formData.is_featured,
    };

    if (editingItem) {
      const { error } = await supabase
        .from('menu_items')
        .update(itemData)
        .eq('id', editingItem.id);

      if (error) {
        toast.error("Erreur lors de la modification");
      } else {
        toast.success("Article modifié avec succès!");
        fetchMenuItems();
        setDialogOpen(false);
        resetForm();
      }
    } else {
      const { error } = await supabase
        .from('menu_items')
        .insert([itemData]);

      if (error) {
        toast.error("Erreur lors de l'ajout");
      } else {
        toast.success("Article ajouté avec succès!");
        fetchMenuItems();
        setDialogOpen(false);
        resetForm();
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cet article?")) return;

    const { error } = await supabase
      .from('menu_items')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error("Erreur lors de la suppression");
    } else {
      toast.success("Article supprimé!");
      fetchMenuItems();
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Chargement...</div>;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/10">
      <div className="bg-hero-gradient py-12 px-4 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="flex flex-wrap gap-3 justify-between items-center mb-8">
            <Link to="/">
              <Button variant="ghost" className="text-white hover:bg-white/20 hover-scale backdrop-blur-sm">
                <Home className="mr-2 h-5 w-5" />
                Retour au Site
              </Button>
            </Link>
            <div className="flex gap-3">
              <Button 
                variant="secondary" 
                onClick={handleLogout} 
                className="hover-scale shadow-lg"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Déconnexion
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-4 mb-4">
            <Sparkles className="h-12 w-12 text-white animate-pulse" />
            <h1 className="text-5xl md:text-6xl font-bold text-white animate-fade-in drop-shadow-2xl">
              Panneau Admin
            </h1>
          </div>
          <p className="text-white/95 text-xl mt-3 animate-fade-in animation-delay-200 drop-shadow-lg">
            Gérez votre restaurant en toute simplicité
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Quick Actions Card */}
        <Card className="mb-8 p-6 bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 border-2 border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-card-hover animate-fade-in">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-xl">
                <Database className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-foreground mb-1">Gestion Avancée de la Base de Données</h3>
                <p className="text-muted-foreground">Accédez à toutes les tables, fonctions et configurations de votre backend</p>
              </div>
            </div>
            <Button 
              className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white shadow-lg hover-scale min-w-[200px]"
              size="lg"
              onClick={() => {
                // This will be replaced by lov-open-backend action
                toast.info("Ouverture du backend...");
              }}
            >
              <Database className="mr-2 h-5 w-5" />
              Ouvrir le Backend
            </Button>
          </div>
        </Card>

        <Tabs defaultValue="menu" className="w-full">
          <TabsList className="grid w-full max-w-4xl mx-auto grid-cols-5 mb-8 h-12 bg-card shadow-lg">
            <TabsTrigger value="menu" className="text-sm md:text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white transition-all">
              Menu
            </TabsTrigger>
            <TabsTrigger value="categories" className="text-sm md:text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white transition-all">
              Catégories
            </TabsTrigger>
            <TabsTrigger value="reservations" className="text-sm md:text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white transition-all">
              Réservations
            </TabsTrigger>
            <TabsTrigger value="comments" className="text-sm md:text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white transition-all">
              Avis
            </TabsTrigger>
            <TabsTrigger value="content" className="text-sm md:text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white transition-all">
              Contenu
            </TabsTrigger>
          </TabsList>

          <TabsContent value="menu" className="animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <div>
                <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  Gestion du Menu
                </h2>
                <p className="text-muted-foreground mt-1">Créez et modifiez vos plats</p>
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    onClick={resetForm}
                    className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white shadow-lg hover-scale"
                    size="lg"
                  >
                    <Plus className="mr-2 h-5 w-5" />
                    Ajouter un Article
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      {editingItem ? "Modifier l'Article" : "Nouvel Article"}
                    </DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="name">Nom *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={3}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="price">Prix (DH) *</Label>
                        <Input
                          id="price"
                          type="number"
                          step="0.01"
                          value={formData.price}
                          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="category">Catégorie *</Label>
                        <Select
                          value={formData.category}
                          onValueChange={(value) => setFormData({ ...formData, category: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {menuCategories.map((category) => (
                              <SelectItem key={category.id} value={category.name}>
                                {category.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="image_file">Image (PC ou Téléphone)</Label>
                        <Input
                          id="image_file"
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setImageFile(file);
                              // Clear URL field if file is selected
                              setFormData({ ...formData, image_url: "" });
                            }
                          }}
                          disabled={uploading}
                        />
                        {imageFile && (
                          <p className="text-sm text-muted-foreground mt-1">
                            Fichier sélectionné: {imageFile.name}
                          </p>
                        )}
                      </div>

                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-background px-2 text-muted-foreground">
                            Ou
                          </span>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="image_url">URL de l'Image</Label>
                        <Input
                          id="image_url"
                          type="url"
                          value={formData.image_url}
                          onChange={(e) => {
                            setFormData({ ...formData, image_url: e.target.value });
                            // Clear file if URL is entered
                            if (e.target.value) {
                              setImageFile(null);
                            }
                          }}
                          placeholder="https://..."
                          disabled={uploading || !!imageFile}
                        />
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="is_available"
                        checked={formData.is_available}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_available: checked })}
                      />
                      <Label htmlFor="is_available">Article disponible</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="is_featured"
                        checked={formData.is_featured}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_featured: checked })}
                      />
                      <Label htmlFor="is_featured">Afficher dans "Nos Spécialités"</Label>
                    </div>

                    <Button type="submit" className="w-full" disabled={uploading}>
                      {uploading ? "Upload en cours..." : editingItem ? "Modifier" : "Ajouter"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-6">
              {menuItems.map((item, index) => (
                <Card 
                  key={item.id} 
                  className="overflow-hidden hover:shadow-card-hover transition-all duration-500 animate-fade-in border-2 hover:border-primary/30 bg-gradient-to-br from-card to-card/50"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex flex-col md:flex-row group">
                    <div className="md:w-48 h-48 bg-gradient-to-br from-primary/10 to-accent/10 overflow-hidden relative">
                      <img 
                        src={item.image_url || menuImages[item.name] || tajineImage}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </div>
                    <div className="flex-1 p-6">
                      <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-3">
                            <h3 className="text-2xl font-bold text-foreground">{item.name}</h3>
                            <span className={`px-3 py-1.5 rounded-full text-sm font-semibold shadow-sm ${item.is_available ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' : 'bg-gradient-to-r from-red-500 to-red-600 text-white'}`}>
                              {item.is_available ? '✓ Disponible' : '✗ Indisponible'}
                            </span>
                            {item.is_featured && (
                              <span className="px-3 py-1.5 rounded-full text-sm font-semibold bg-gradient-to-r from-primary to-accent text-white shadow-sm animate-pulse">
                                ⭐ Spécialité
                              </span>
                            )}
                          </div>
                          <p className="text-muted-foreground mb-4 leading-relaxed">{item.description}</p>
                          <div className="flex flex-wrap gap-6 text-base items-center">
                            <span className="font-bold text-primary text-2xl">{item.price} DH</span>
                            <span className="text-muted-foreground bg-secondary/50 px-3 py-1 rounded-lg">📍 {item.category}</span>
                          </div>
                        </div>
                        <div className="flex lg:flex-col gap-2 w-full lg:w-auto">
                          <Button variant="outline" size="icon" onClick={() => handleEdit(item)} className="hover-scale border-2 hover:border-primary/50 h-11 w-11">
                            <Pencil className="h-5 w-5" />
                          </Button>
                          <Button variant="destructive" size="icon" onClick={() => handleDelete(item.id)} className="hover-scale h-11 w-11">
                            <Trash2 className="h-5 w-5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="categories">
            <CategoryManager />
          </TabsContent>

          <TabsContent value="comments">
            <CommentsManager />
          </TabsContent>

          <TabsContent value="reservations" className="animate-fade-in">
            <div className="mb-8">
              <div>
                <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  Gestion des Réservations
                </h2>
                <p className="text-muted-foreground mt-2 text-lg">
                  {reservations.length} réservation{reservations.length > 1 ? 's' : ''} au total
                </p>
              </div>
            </div>

            <div className="grid gap-6">
              {reservations.length === 0 ? (
                <Card className="p-12 text-center border-2 border-dashed border-primary/20 bg-gradient-to-br from-card to-secondary/10">
                  <Calendar className="mx-auto h-16 w-16 text-primary/40 mb-4 animate-pulse" />
                  <p className="text-muted-foreground text-lg">Aucune réservation pour le moment</p>
                </Card>
              ) : (
                reservations.map((reservation, index) => (
                  <Card 
                    key={reservation.id} 
                    className="overflow-hidden hover:shadow-card-hover transition-all duration-500 animate-fade-in border-2 hover:border-primary/20 bg-gradient-to-br from-card to-card/50"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="p-6">
                      <div className="flex flex-col lg:flex-row justify-between items-start gap-4 mb-4">
                        <div className="flex-1 w-full">
                          <div className="flex flex-wrap items-center gap-3 mb-4">
                            <h3 className="text-2xl font-bold text-foreground">{reservation.name}</h3>
                            <span className={`px-4 py-1.5 rounded-full text-sm font-semibold shadow-sm ${
                              reservation.status === 'confirmed' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' :
                              reservation.status === 'cancelled' ? 'bg-gradient-to-r from-red-500 to-red-600 text-white' :
                              'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white'
                            }`}>
                              {reservation.status === 'confirmed' ? '✓ Confirmée' :
                               reservation.status === 'cancelled' ? '✗ Annulée' : '⏳ En attente'}
                            </span>
                          </div>
                          
                          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-muted-foreground">
                            <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors">
                              <Mail className="h-5 w-5 text-primary flex-shrink-0" />
                              <span className="truncate text-sm">{reservation.email}</span>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors">
                              <Phone className="h-5 w-5 text-primary flex-shrink-0" />
                              <span className="text-sm">{reservation.phone}</span>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors">
                              <Calendar className="h-5 w-5 text-primary flex-shrink-0" />
                              <span className="text-sm">{new Date(reservation.date).toLocaleDateString('fr-FR')}</span>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors">
                              <Clock className="h-5 w-5 text-primary flex-shrink-0" />
                              <span className="text-sm">{reservation.time}</span>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors">
                              <Users className="h-5 w-5 text-primary flex-shrink-0" />
                              <span className="text-sm">{reservation.guests} personne{reservation.guests > 1 ? 's' : ''}</span>
                            </div>
                          </div>

                          {reservation.special_requests && (
                            <div className="mt-4 p-4 bg-gradient-to-r from-primary/5 to-accent/5 rounded-xl border border-primary/10">
                              <p className="text-sm font-semibold mb-2 text-primary">Demandes spéciales:</p>
                              <p className="text-sm text-muted-foreground leading-relaxed">{reservation.special_requests}</p>
                            </div>
                          )}
                        </div>

                        <div className="flex lg:flex-col gap-2 w-full lg:w-auto">
                          {reservation.status !== 'confirmed' && (
                            <Button 
                              variant="outline" 
                              size="icon"
                              onClick={() => handleReservationStatus(reservation.id, 'confirmed')}
                              className="hover-scale text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200 hover:border-green-300 h-11 w-11"
                              title="Confirmer"
                            >
                              <CheckCircle className="h-5 w-5" />
                            </Button>
                          )}
                          {reservation.status !== 'cancelled' && (
                            <Button 
                              variant="outline" 
                              size="icon"
                              onClick={() => handleReservationStatus(reservation.id, 'cancelled')}
                              className="hover-scale text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200 hover:border-orange-300 h-11 w-11"
                              title="Annuler"
                            >
                              <XCircle className="h-5 w-5" />
                            </Button>
                          )}
                          <Button 
                            variant="destructive" 
                            size="icon" 
                            onClick={() => handleDeleteReservation(reservation.id)}
                            className="hover-scale h-11 w-11"
                            title="Supprimer"
                          >
                            <Trash2 className="h-5 w-5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="content" className="animate-fade-in">
            <div className="mb-8">
              <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Contenu du Site
              </h2>
              <p className="text-muted-foreground mt-1">Modifiez tous les textes visibles sur votre site web</p>
            </div>

            <Card className="p-8 bg-gradient-to-br from-card to-card/50 border-2">
              <div className="space-y-8">
                {['general', 'sections', 'features', 'pages'].map((category) => {
                  const categorySettings = siteSettings.filter(s => s.category === category);
                  if (categorySettings.length === 0) return null;

                  const categoryTitles: Record<string, string> = {
                    general: '🏠 Informations Générales',
                    sections: '📑 Titres des Sections',
                    features: '⭐ Avantages & Caractéristiques',
                    pages: '📄 Pages',
                  };

                  return (
                    <div key={category} className="space-y-4">
                      <h3 className="text-xl font-bold text-foreground border-b-2 border-primary/20 pb-2">
                        {categoryTitles[category]}
                      </h3>
                      <div className="grid gap-4">
                        {categorySettings.map((setting) => (
                          <div key={setting.id} className="space-y-2">
                            <Label htmlFor={setting.key} className="text-base font-medium">
                              {setting.label}
                            </Label>
                            {setting.key.includes('description') ? (
                              <Textarea
                                id={setting.key}
                                value={editingSettings[setting.key] || ''}
                                onChange={(e) => setEditingSettings({
                                  ...editingSettings,
                                  [setting.key]: e.target.value
                                })}
                                rows={3}
                                className="text-base"
                              />
                            ) : (
                              <Input
                                id={setting.key}
                                value={editingSettings[setting.key] || ''}
                                onChange={(e) => setEditingSettings({
                                  ...editingSettings,
                                  [setting.key]: e.target.value
                                })}
                                className="text-base h-12"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}

                <Button 
                  onClick={handleUpdateSettings}
                  className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white shadow-lg hover-scale h-14 text-lg"
                  size="lg"
                >
                  💾 Sauvegarder les Modifications
                </Button>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;

"use client";

import { useState } from "react";
import {
  Sparkles,
  BookOpen,
  Image as ImageIcon,
  Layers,
  Plus,
  ChevronRight,
  Settings,
  Palette,
  CheckCircle2,
  Circle,
  Loader2,
  Download,
  AlertCircle,
  RefreshCw,
  Pencil,
  RotateCcw,
  Save,
  FileText,
  Share2,
  Archive,
  LayoutGrid,
  Copy,
  ShoppingBag,
  Eye
} from "lucide-react";

interface Concept {
  id: number;
  concept: string;
  prompt_suggestion: string;
}

interface GeneratedImage {
  conceptId: number;
  url: string;
  status: "pending" | "generating" | "done" | "error";
  error?: string;
}

export default function Home() {
  // Stany aplikacji
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    style: "",
    pages: 10,
    targetAudience: "adults" as "children" | "adults"
  });

  // Stan generowania obrazów
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [imageProgress, setImageProgress] = useState({ current: 0, total: 0 });
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);

  // Stan PDF
  const [pdfSelectedIds, setPdfSelectedIds] = useState<number[]>([]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);

  // Stan okładki
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [selectedCoverImageId, setSelectedCoverImageId] = useState<number | null>(null);

  // Stan edycji konceptu
  const [editingConceptId, setEditingConceptId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState("");
  const [regeneratingId, setRegeneratingId] = useState<number | null>(null);

  // Stan SEO KDP (Krok 6)
  const [kdpSeo, setKdpSeo] = useState<any>(null);
  const [isGeneratingKdpSeo, setIsGeneratingKdpSeo] = useState(false);
  const [kdpSeoError, setKdpSeoError] = useState<string | null>(null);

  // Stan SEO Etsy (Krok 7)
  const [etsySeo, setEtsySeo] = useState<any>(null);
  const [isGeneratingEtsySeo, setIsGeneratingEtsySeo] = useState(false);
  const [etsySeoError, setEtsySeoError] = useState<string | null>(null);

  // Stan Social Media (Krok 8)
  const [socialData, setSocialData] = useState<any>(null);
  const [isGeneratingSocial, setIsGeneratingSocial] = useState(false);
  const [socialError, setSocialError] = useState<string | null>(null);

  // Stan ZIP (Krok 8)
  const [isGeneratingZip, setIsGeneratingZip] = useState(false);

  // Stan A+ Content (Krok 9)
  const [heroBannerUrl, setHeroBannerUrl] = useState<string | null>(null);
  const [interiorBannerUrl, setInteriorBannerUrl] = useState<string | null>(null);
  const [isGeneratingBanners, setIsGeneratingBanners] = useState(false);

  // Kopiowanie do schowka
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Handlery konceptów
  const toggleSelect = (id: number) => {
    if (editingConceptId === id) return; // nie zmieniaj zaznaczenia podczas edycji
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedIds.length === concepts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(concepts.map(c => c.id));
    }
  };

  const startEditConcept = (id: number, text: string) => {
    setEditingConceptId(id);
    setEditingText(text);
  };

  const saveEditConcept = () => {
    if (editingConceptId === null) return;
    setConcepts(prev =>
      prev.map(c =>
        c.id === editingConceptId ? { ...c, concept: editingText } : c
      )
    );
    setEditingConceptId(null);
    setEditingText("");
  };

  const regenerateConcept = async (id: number) => {
    setRegeneratingId(id);
    try {
      const res = await fetch("/api/generate-concepts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          style: formData.style,
          pages: 1,
        }),
      });
      const data = await res.json();
      if (data.success && data.concepts?.length > 0) {
        const newConcept = data.concepts[0];
        setConcepts(prev =>
          prev.map(c =>
            c.id === id ? { ...c, concept: newConcept.concept, prompt_suggestion: newConcept.prompt_suggestion } : c
          )
        );
      }
    } catch (err) {
      console.error("Błąd regeneracji:", err);
    } finally {
      setRegeneratingId(null);
    }
  };

  const downloadImage = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleGenerateConcepts = async () => {
    if (!formData.title) return;
    setLoading(true);
    setError(null);
    setStep(2);
    try {
      const res = await fetch("/api/generate-concepts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setConcepts(data.concepts);
        setSelectedIds(data.concepts.map((c: Concept) => c.id));
      } else {
        setError(data.error || "Nie udało się wygenerować konceptów.");
      }
    } catch (err) {
      console.error("Błąd podczas generowania konceptów:", err);
      setError("Wystąpił nieoczekiwany błąd połączenia.");
    } finally {
      setLoading(false);
    }
  };

  // Handler generowania obrazów
  const handleGenerateImages = async () => {
    const selectedConcepts = concepts.filter(c => selectedIds.includes(c.id));
    if (selectedConcepts.length === 0) return;

    setStep(3);
    setIsGeneratingImages(true);
    setImageProgress({ current: 0, total: selectedConcepts.length });

    // Inicjalizuj status obrazów
    const initialImages: GeneratedImage[] = selectedConcepts.map(c => ({
      conceptId: c.id,
      url: "",
      status: "pending" as const,
    }));
    setGeneratedImages(initialImages);

    // Generuj obrazy sekwencyjnie (aby nie przekroczyć limitów API)
    for (let i = 0; i < selectedConcepts.length; i++) {
      const concept = selectedConcepts[i];
      setImageProgress({ current: i + 1, total: selectedConcepts.length });

      // Ustaw status "generating" dla bieżącego obrazu
      setGeneratedImages(prev =>
        prev.map(img =>
          img.conceptId === concept.id ? { ...img, status: "generating" } : img
        )
      );

      try {
        const res = await fetch("/api/generate-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: concept.prompt_suggestion,
            style: formData.style,
          }),
        });

        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          setGeneratedImages(prev =>
            prev.map(img =>
              img.conceptId === concept.id ? { ...img, status: "done", url } : img
            )
          );
        } else {
          const errorData = await res.json().catch(() => ({}));
          setGeneratedImages(prev =>
            prev.map(img =>
              img.conceptId === concept.id
                ? { ...img, status: "error", error: errorData.error || "Błąd generowania" }
                : img
            )
          );
        }
      } catch (err) {
        setGeneratedImages(prev =>
          prev.map(img =>
            img.conceptId === concept.id
              ? { ...img, status: "error", error: "Błąd połączenia z serwerem" }
              : img
          )
        );
      }

      // Krótka pauza między żądaniami, aby uniknąć rate-limitów
      if (i < selectedConcepts.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    setIsGeneratingImages(false);
  };

  const completedImages = generatedImages.filter(img => img.status === "done");
  const errorImages = generatedImages.filter(img => img.status === "error");

  // Przejście do Kroku 4 – inicjalizacja zaznaczonych obrazów
  const goToStep4 = () => {
    const doneIds = completedImages.map(img => img.conceptId);
    setPdfSelectedIds(doneIds);
    setPdfError(null);
    setCoverError(null);
    // Ustaw pierwszy obraz jako domyślny do okładki
    if (doneIds.length > 0 && !selectedCoverImageId) {
      setSelectedCoverImageId(doneIds[0]);
    }
    setStep(4);
  };

  // Dodaje tytuł i podpis autora na okładkę za pomocą Canvas API (przeglądarka ma fonty)
  const addTextOverlay = (imageUrl: string, title: string, author: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas not supported"));

        const W = canvas.width;
        const H = canvas.height;
        const BANNER_H = Math.round(H * 0.14); // ~14% na baner tytułowy
        const BOTTOM_H = Math.round(H * 0.07); // ~7% na podpis

        // Rysuj obraz przesunięty w dół o wysokość banera
        ctx.drawImage(img, 0, BANNER_H, W, H - BANNER_H - BOTTOM_H, 0, BANNER_H, W, H - BANNER_H - BOTTOM_H);

        // Czarny baner na górze
        ctx.fillStyle = "black";
        ctx.fillRect(0, 0, W, BANNER_H);

        // Tytuł — biały, bold, wycentrowany
        const safeTitle = title.toUpperCase();
        let fontSize = Math.round(W * 0.055);
        ctx.font = `900 ${fontSize}px Arial, Helvetica, sans-serif`;
        // Zmniejsz czcionkę jeśli tekst nie mieści się
        while (ctx.measureText(safeTitle).width > W * 0.85 && fontSize > 30) {
          fontSize -= 4;
          ctx.font = `900 ${fontSize}px Arial, Helvetica, sans-serif`;
        }
        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.letterSpacing = "4px";
        ctx.fillText(safeTitle, W / 2, BANNER_H / 2);

        // Dolny baner — kremowy
        ctx.fillStyle = "#fcfaf8";
        ctx.fillRect(0, H - BOTTOM_H, W, BOTTOM_H);

        // Podpis autora
        const authorFontSize = Math.round(W * 0.018);
        ctx.font = `400 ${authorFontSize}px Georgia, "Times New Roman", serif`;
        ctx.fillStyle = "#333";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.letterSpacing = "2px";
        ctx.fillText(author, W / 2, H - BOTTOM_H / 2);

        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => reject(new Error("Nie udało się załadować obrazu"));
      img.src = imageUrl;
    });
  };

  // Generowanie okładki
  const handleGenerateCover = async () => {
    if (!selectedCoverImageId) return;
    setIsGeneratingCover(true);
    setCoverError(null);

    try {
      const coverImg = generatedImages.find(
        img => img.conceptId === selectedCoverImageId && img.status === "done"
      );
      if (!coverImg) throw new Error("Nie znaleziono wybranego obrazu.");

      // Konwertuj blob URL na base64
      const response = await fetch(coverImg.url);
      const blob = await response.blob();
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });

      const res = await fetch("/api/generate-cover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          title: formData.title,
        }),
      });

      if (res.ok) {
        const coverBlob = await res.blob();
        const rawUrl = URL.createObjectURL(coverBlob);

        // Dodaj tekst po stronie klienta (Canvas API)
        const finalUrl = await addTextOverlay(rawUrl, formData.title, "Bartłomiej Żubkowski");
        URL.revokeObjectURL(rawUrl);
        setCoverImageUrl(finalUrl);
      } else {
        const errData = await res.json().catch(() => ({}));
        setCoverError(errData.error || "Nie udało się wygenerować okładki.");
      }
    } catch (err: any) {
      console.error("Błąd okładki:", err);
      setCoverError(err.message || "Wystąpił błąd.");
    } finally {
      setIsGeneratingCover(false);
    }
  };

  const handleDownloadCover = () => {
    if (!coverImageUrl) return;
    const a = document.createElement("a");
    a.href = coverImageUrl;
    a.download = `okladka-${formData.title || "kolorowanka"}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Toggle dla PDF
  const togglePdfSelect = (id: number) => {
    setPdfSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAllPdf = () => {
    const allDoneIds = completedImages.map(img => img.conceptId);
    if (pdfSelectedIds.length === allDoneIds.length) {
      setPdfSelectedIds([]);
    } else {
      setPdfSelectedIds(allDoneIds);
    }
  };

  // Pobieranie PDF
  const handleDownloadPDF = async () => {
    if (pdfSelectedIds.length === 0) return;
    setIsGeneratingPdf(true);
    setPdfError(null);

    try {
      // ===== GENEROWANIE PDF PO STRONIE PRZEGLĄDARKI (CLIENT-SIDE) =====
      const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");

      const selectedImgs = generatedImages.filter(
        img => img.status === "done" && pdfSelectedIds.includes(img.conceptId)
      );

      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

      const PAGE_WIDTH = 621; // 8.625 cali
      const PAGE_HEIGHT = 810; // 11.25 cali
      const SAFE_MARGIN = 27; // ~0.375 cala

      // Strony kolorowanek
      for (const img of selectedImgs) {
        const response = await fetch(img.url);
        const arrayBuffer = await response.arrayBuffer();
        const uint8 = new Uint8Array(arrayBuffer);

        let embeddedImg;
        if (uint8[0] === 0x89 && uint8[1] === 0x50) {
          embeddedImg = await pdfDoc.embedPng(uint8);
        } else {
          embeddedImg = await pdfDoc.embedJpg(uint8);
        }

        const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
        page.drawImage(embeddedImg, {
          x: SAFE_MARGIN,
          y: SAFE_MARGIN,
          width: PAGE_WIDTH - (SAFE_MARGIN * 2),
          height: PAGE_HEIGHT - (SAFE_MARGIN * 2),
        });

        // Pusta strona po rysunku
        pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      }

      // Strona z podziękowaniami
      const lastPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      const textX = SAFE_MARGIN + 40;
      let currentY = PAGE_HEIGHT - 100;

      lastPage.drawText("Thank you for being here!", {
        x: textX, y: currentY, size: 24, font: fontBold,
      });
      currentY -= 60;

      const mainText = "My name is Bartlomiej Zubkowski, I come from Poland, and creating coloring books is my absolute passion. I am honored and deeply grateful that you decided to purchase my book. I poured my heart into it, and I truly hope that coloring these pages brings you as much joy as creating them brought me!";
      const wrapTextPdf = (text: string, maxChars: number) => {
        const words = text.split(' ');
        const lines: string[] = [];
        let line = '';
        for (const word of words) {
          if ((line + word).length > maxChars) {
            lines.push(line.trim());
            line = word + ' ';
          } else {
            line += word + ' ';
          }
        }
        lines.push(line.trim());
        return lines;
      };

      for (const line of wrapTextPdf(mainText, 50)) {
        lastPage.drawText(line, { x: textX, y: currentY, size: 12, font });
        currentY -= 18;
      }
      currentY -= 40;

      lastPage.drawText("Do you have an idea for the next coloring book?", {
        x: textX, y: currentY, size: 16, font: fontBold,
      });
      currentY -= 30;

      const subText = "If you have a specific theme, a dream style, or a vision you'd love to see in my next coloring book - please let me know! I would love to hear your ideas.";
      for (const line of wrapTextPdf(subText, 55)) {
        lastPage.drawText(line, { x: textX, y: currentY, size: 11, font });
        currentY -= 16;
      }
      currentY -= 40;

      lastPage.drawText("Write to me at: bartlomiej.zubkowski@gmail.com", {
        x: textX, y: currentY, size: 12, font: fontBold, color: rgb(0.1, 0.4, 0.7),
      });
      currentY -= 40;

      lastPage.drawText("Thank you once again, and happy coloring!", {
        x: textX, y: currentY, size: 12, font: fontItalic,
      });
      currentY -= 30;

      lastPage.drawText("Bartlomiej Zubkowski", {
        x: textX, y: currentY, size: 14, font: fontBold,
      });

      // Zapisz i pobierz
      const pdfBytes = await pdfDoc.save();
      const pdfBlob = new Blob([pdfBytes.slice().buffer as ArrayBuffer], { type: "application/pdf" });
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${formData.title || "kolorowanka"} - Bartlomiej Zubkowski.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setPdfDownloaded(true);
    } catch (err) {
      console.error("Błąd PDF:", err);
      setPdfError("Wystąpił błąd podczas generowania PDF.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // ===== KROK 5: SEO AMAZON KDP =====
  const handleGenerateKdpSeo = async () => {
    setIsGeneratingKdpSeo(true);
    setKdpSeoError(null);
    try {
      const res = await fetch("/api/generate-seo-kdp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          style: formData.style,
          concepts,
          targetAudience: formData.targetAudience === "children" ? "Children" : "Adults",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setKdpSeo(data.seo);
      } else {
        setKdpSeoError(data.error || "Nie udało się wygenerować SEO.");
      }
    } catch (err: any) {
      setKdpSeoError(err.message);
    } finally {
      setIsGeneratingKdpSeo(false);
    }
  };

  // ===== KROK 6: SEO ETSY =====
  const handleGenerateEtsySeo = async () => {
    setIsGeneratingEtsySeo(true);
    setEtsySeoError(null);
    try {
      const res = await fetch("/api/generate-seo-etsy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          style: formData.style,
          concepts,
          targetAudience: formData.targetAudience === "children" ? "Children" : "Adults",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEtsySeo(data.seo);
      } else {
        setEtsySeoError(data.error || "Nie udało się wygenerować SEO.");
      }
    } catch (err: any) {
      setEtsySeoError(err.message);
    } finally {
      setIsGeneratingEtsySeo(false);
    }
  };

  // ===== KROK 7: SOCIAL MEDIA =====
  const handleGenerateSocial = async () => {
    setIsGeneratingSocial(true);
    setSocialError(null);
    try {
      const res = await fetch("/api/generate-social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          style: formData.style,
          concepts,
          targetAudience: formData.targetAudience === "children" ? "Children" : "Adults",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSocialData(data.social);
      } else {
        setSocialError(data.error || "Nie udało się wygenerować postów.");
      }
    } catch (err: any) {
      setSocialError(err.message);
    } finally {
      setIsGeneratingSocial(false);
    }
  };

  // ===== KROK 8: EKSPORT ZIP =====
  const handleDownloadZip = async () => {
    setIsGeneratingZip(true);
    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();

      // Folder 1: Produkt gotowy
      const folder1 = zip.folder("1_Produkt_Gotowy_do_Druku")!;
      // PDF (regenerate)
      const pdfSelectedImgs = generatedImages.filter(
        img => img.status === "done" && pdfSelectedIds.includes(img.conceptId)
      );
      // Dodaj obrazy jako PNG
      for (let i = 0; i < pdfSelectedImgs.length; i++) {
        const response = await fetch(pdfSelectedImgs[i].url);
        const blob = await response.blob();
        folder1.file(`strona_${i + 1}.png`, blob);
      }
      // Okładka
      if (coverImageUrl) {
        const coverRes = await fetch(coverImageUrl);
        const coverBlob = await coverRes.blob();
        folder1.file("okladka.png", coverBlob);
      }

      // Folder 2: Pojedyncze grafiki
      const folder2 = zip.folder("2_Pojedyncze_Grafiki")!;
      const allDone = generatedImages.filter(img => img.status === "done");
      for (let i = 0; i < allDone.length; i++) {
        const response = await fetch(allDone[i].url);
        const blob = await response.blob();
        folder2.file(`grafika_${i + 1}.png`, blob);
      }

      // Folder 3: SEO
      const folder3 = zip.folder("3_SEO_Platformy_Sprzedazowe")!;
      if (kdpSeo) {
        const kdpText = `AMAZON KDP SEO\n\nTitle: ${kdpSeo.title}\n\nSubtitle: ${kdpSeo.subtitle}\n\nDescription:\n${kdpSeo.description}\n\nKeywords:\n${(kdpSeo.keywords || []).join("\n")}\n\nCategories:\n${(kdpSeo.categories || []).join("\n")}`;
        folder3.file("SEO_Amazon_KDP.txt", kdpText);
      }
      if (etsySeo) {
        const etsyText = `ETSY SEO\n\nTitle: ${etsySeo.title}\n\nCategory: ${etsySeo.category}\n\nDescription:\n${etsySeo.description}\n\nTags:\n${(etsySeo.tags || []).join(", ")}\n\nMaterials:\n${(etsySeo.materials || []).join(", ")}`;
        folder3.file("SEO_Etsy.txt", etsyText);
      }

      // Folder 4: Social Media
      const folder4 = zip.folder("4_Promocja_Social_Media")!;
      if (socialData) {
        if (socialData.instagramCarousel) {
          folder4.file("Instagram_Carousel.txt", `${socialData.instagramCarousel.caption}\n\nHashtags: ${(socialData.instagramCarousel.hashtags || []).map((h: string) => "#" + h).join(" ")}`);
        }
        if (socialData.instagramReels) {
          folder4.file("Instagram_Reels_TikTok.txt", `${socialData.instagramReels.caption}\n\nHashtags: ${(socialData.instagramReels.hashtags || []).map((h: string) => "#" + h).join(" ")}`);
        }
        if (socialData.twitter) {
          folder4.file("Twitter_X.txt", socialData.twitter.text);
        }
        if (socialData.facebook) {
          folder4.file("Facebook.txt", socialData.facebook.text);
        }
        if (socialData.pinterest) {
          folder4.file("Pinterest.txt", `Title: ${socialData.pinterest.pinTitle}\n\nDescription: ${socialData.pinterest.pinDescription}`);
        }
      }

      // Folder 5: A+ Content (placeholder)
      zip.folder("5_A_Plus_Content_Amazon");

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${formData.title || "kolorowanka"} - Bartlomiej Zubkowski - Kopia Zapasowa.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error("Błąd ZIP:", err);
    } finally {
      setIsGeneratingZip(false);
    }
  };

  // Helper: przycisk kopiowania
  const CopyBtn = ({ text, field }: { text: string; field: string }) => (
    <button
      onClick={() => copyToClipboard(text, field)}
      className="ml-2 p-1.5 rounded-lg bg-slate-50 hover:bg-purple-50 text-slate-400 hover:text-purple-500 transition-all"
      title="Kopiuj"
    >
      {copiedField === field ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Copy size={14} />}
    </button>
  );

  // ===== KROK 9: A+ CONTENT BANNERS =====
  const generateBanners = async () => {
    setIsGeneratingBanners(true);
    try {
      // Banner 1: Hero (970x600)
      const heroCanvas = document.createElement("canvas");
      heroCanvas.width = 970;
      heroCanvas.height = 600;
      const hCtx = heroCanvas.getContext("2d")!;

      // Ciemne tło z gradientem
      const grad = hCtx.createLinearGradient(0, 0, 970, 600);
      grad.addColorStop(0, "#1a1a2e");
      grad.addColorStop(1, "#16213e");
      hCtx.fillStyle = grad;
      hCtx.fillRect(0, 0, 970, 600);

      // Dekoracyjne elementy
      hCtx.fillStyle = "rgba(139, 92, 246, 0.08)";
      hCtx.beginPath();
      hCtx.arc(150, 500, 300, 0, Math.PI * 2);
      hCtx.fill();
      hCtx.beginPath();
      hCtx.arc(850, 100, 200, 0, Math.PI * 2);
      hCtx.fill();

      // Okładka po lewej (z cieniem)
      if (coverImageUrl) {
        const coverImg = await loadImage(coverImageUrl);
        const cw = 280;
        const ch = 360;
        const cx = 60;
        const cy = (600 - ch) / 2;
        // Drop shadow
        hCtx.shadowColor = "rgba(0,0,0,0.5)";
        hCtx.shadowBlur = 30;
        hCtx.shadowOffsetX = 10;
        hCtx.shadowOffsetY = 10;
        hCtx.drawImage(coverImg, cx, cy, cw, ch);
        hCtx.shadowColor = "transparent";
        // Biała ramka
        hCtx.strokeStyle = "rgba(255,255,255,0.3)";
        hCtx.lineWidth = 2;
        hCtx.strokeRect(cx, cy, cw, ch);
      }

      // Tytuł po prawej
      hCtx.fillStyle = "white";
      hCtx.textAlign = "left";
      hCtx.font = "900 38px Arial, Helvetica, sans-serif";
      const titleLines = wrapCanvasText(hCtx, formData.title.toUpperCase(), 480);
      let ty = 180;
      for (const line of titleLines) {
        hCtx.fillText(line, 420, ty);
        ty += 50;
      }

      // Subtitle
      hCtx.font = "400 18px Georgia, serif";
      hCtx.fillStyle = "rgba(255,255,255,0.7)";
      hCtx.fillText("A Coloring Book by", 420, ty + 20);
      hCtx.font = "700 22px Georgia, serif";
      hCtx.fillStyle = "rgba(139, 92, 246, 0.9)";
      hCtx.fillText("Bartłomiej Żubkowski", 420, ty + 50);

      // Badge
      hCtx.fillStyle = "rgba(139, 92, 246, 0.2)";
      roundRect(hCtx, 420, ty + 80, 200, 36, 18);
      hCtx.fill();
      hCtx.fillStyle = "rgba(255,255,255,0.9)";
      hCtx.font = "700 13px Arial, sans-serif";
      hCtx.textAlign = "center";
      hCtx.fillText("★ AVAILABLE ON AMAZON", 520, ty + 103);
      hCtx.textAlign = "left";

      setHeroBannerUrl(heroCanvas.toDataURL("image/jpeg", 0.92));

      // Banner 2: Interior (970x600)
      const intCanvas = document.createElement("canvas");
      intCanvas.width = 970;
      intCanvas.height = 600;
      const iCtx = intCanvas.getContext("2d")!;

      // Jasne tło
      const iGrad = iCtx.createLinearGradient(0, 0, 0, 600);
      iGrad.addColorStop(0, "#faf5ff");
      iGrad.addColorStop(1, "#f0e6ff");
      iCtx.fillStyle = iGrad;
      iCtx.fillRect(0, 0, 970, 600);

      // Nagłówek
      iCtx.fillStyle = "#1e1b4b";
      iCtx.textAlign = "center";
      iCtx.font = "900 42px Arial, Helvetica, sans-serif";
      iCtx.fillText("Look Inside!", 485, 70);

      // Linia dekoracyjna
      iCtx.strokeStyle = "rgba(139, 92, 246, 0.4)";
      iCtx.lineWidth = 3;
      iCtx.beginPath();
      iCtx.moveTo(370, 90);
      iCtx.lineTo(600, 90);
      iCtx.stroke();

      // 3 miniatury stron
      const thumbs = completedImages.slice(0, 3);
      const tw = 250;
      const th = 320;
      const spacing = 30;
      const startX = (970 - 3 * tw - 2 * spacing) / 2;
      for (let i = 0; i < Math.min(3, thumbs.length); i++) {
        const tx = startX + i * (tw + spacing);
        const tY = 110;
        // Cień karty
        iCtx.shadowColor = "rgba(0,0,0,0.15)";
        iCtx.shadowBlur = 15;
        iCtx.shadowOffsetY = 5;
        iCtx.fillStyle = "white";
        roundRect(iCtx, tx, tY, tw, th, 12);
        iCtx.fill();
        iCtx.shadowColor = "transparent";

        try {
          const img = await loadImage(thumbs[i].url);
          iCtx.save();
          roundRect(iCtx, tx + 8, tY + 8, tw - 16, th - 16, 8);
          iCtx.clip();
          iCtx.drawImage(img, tx + 8, tY + 8, tw - 16, th - 16);
          iCtx.restore();
        } catch { }
      }

      // 3 hasła z korzyściami
      const benefits = [
        "✨ Premium Quality 300 DPI",
        "🎨 Perfect for All Skill Levels",
        "📖 Single-Sided Pages"
      ];
      iCtx.textAlign = "center";
      iCtx.fillStyle = "#4c1d95";
      iCtx.font = "700 16px Arial, sans-serif";
      for (let i = 0; i < benefits.length; i++) {
        const bx = startX + i * (tw + spacing) + tw / 2;
        iCtx.fillText(benefits[i], bx, 465);
      }

      // Footer
      iCtx.fillStyle = "rgba(139, 92, 246, 0.15)";
      roundRect(iCtx, 0, 500, 970, 100, 0);
      iCtx.fill();
      iCtx.fillStyle = "#6d28d9";
      iCtx.font = "700 20px Arial, sans-serif";
      iCtx.fillText("Order Your Copy Today on Amazon!", 485, 550);

      setInteriorBannerUrl(intCanvas.toDataURL("image/jpeg", 0.92));
    } catch (err) {
      console.error("Błąd generowania banerów:", err);
    } finally {
      setIsGeneratingBanners(false);
    }
  };

  // Helpers for Canvas
  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  };

  const wrapCanvasText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const words = text.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      const test = line + word + " ";
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line.trim());
        line = word + " ";
      } else {
        line = test;
      }
    }
    lines.push(line.trim());
    return lines;
  };

  const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const downloadBanner = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <main className="min-h-screen p-6 lg:p-12 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex justify-between items-center mb-12">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 premium-gradient rounded-xl flex items-center justify-center text-white shadow-lg shadow-purple-200">
            <Sparkles size={24} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Coloring<span className="premium-text">Book</span>.ai
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <button className="p-2 rounded-full hover:bg-white hover:shadow-sm transition-all text-slate-500">
            <Settings size={20} />
          </button>
          <div className="h-6 w-px bg-slate-200 mx-2"></div>
          <button className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium hover:shadow-md transition-all">
            Zaloguj się
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="grid lg:grid-cols-12 gap-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <nav className="space-y-4">
            {[
              { id: 1, label: "Konfiguracja", icon: Settings },
              { id: 2, label: "Koncepty Treści", icon: BookOpen },
              { id: 3, label: "Generowanie Obrazów", icon: ImageIcon },
              { id: 4, label: "Okładka i PDF", icon: Layers },
              { id: 5, label: "SEO Amazon KDP", icon: FileText },
              { id: 6, label: "SEO Etsy", icon: ShoppingBag },
              { id: 7, label: "Social Media", icon: Share2 },
              { id: 8, label: "Eksport ZIP", icon: Archive },
              { id: 9, label: "A+ Content", icon: LayoutGrid }
            ].map((s) => (
              <div
                key={s.id}
                onClick={() => setStep(s.id)}
                className={`flex items-center gap-3 p-4 rounded-2xl border transition-all cursor-pointer ${step === s.id
                  ? "bg-white border-purple-200 shadow-md shadow-purple-50 text-purple-600"
                  : "border-transparent text-slate-400 hover:bg-slate-50 hover:text-slate-600"
                  }`}
              >
                <div className={`p-2 rounded-lg ${step === s.id ? "bg-purple-50 text-purple-600" : "bg-slate-50 text-slate-400"}`}>
                  <s.icon size={20} />
                </div>
                <span className="font-medium text-sm">{s.label}</span>
                {step > s.id && <div className="ml-auto w-2 h-2 rounded-full bg-emerald-400" />}
              </div>
            ))}
          </nav>

          <div className="mt-12 p-6 glass rounded-3xl border-white/40 shadow-xl shadow-slate-100 bg-white/40">
            <h3 className="font-bold text-slate-800 mb-2">Potrzebujesz pomocy?</h3>
            <p className="text-sm text-slate-500 leading-relaxed mb-4">
              Nasze AI pomoże Ci przygotować kompletną kolorowankę w mniej niż 10 minut.
            </p>
            <button className="text-sm font-semibold text-purple-600 flex items-center gap-1 hover:gap-2 transition-all">
              Zobacz tutorial <ChevronRight size={16} />
            </button>
          </div>
        </aside>

        {/* Content Area */}
        <section className="lg:col-span-9 bg-white rounded-[32px] p-8 lg:p-12 shadow-2xl shadow-slate-200/60 border border-slate-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 premium-gradient opacity-[0.03] rounded-bl-full pointer-events-none" />

          {/* ========== KROK 1: KONFIGURACJA ========== */}
          {step === 1 && (
            <div className="max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              <span className="inline-block px-3 py-1 rounded-full bg-purple-50 text-purple-600 text-[10px] font-bold tracking-wider uppercase mb-4">
                KROK 1: FUNDAMENTY
              </span>
              <h2 className="text-3xl font-bold text-slate-900 mb-8 tracking-tight">
                Zaprojektuj swoją nową <br />
                <span className="premium-text underline decoration-purple-200 underline-offset-8">kolorowankę Marzeń</span>
              </h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Grupa docelowa</label>
                  <div className="flex gap-3">
                    {(["children", "adults"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setFormData({ ...formData, targetAudience: t })}
                        className={`flex-1 px-5 py-4 rounded-2xl border font-bold text-sm transition-all ${formData.targetAudience === t
                          ? "bg-purple-50 border-purple-300 text-purple-700 ring-2 ring-purple-100"
                          : "bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200"
                          }`}
                      >
                        {t === "children" ? "👶 Dla dzieci" : "🧑 Dla dorosłych"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Tytuł lub Temat Przewodni</label>
                  <input
                    type="text"
                    placeholder="np. Magiczne Ogrody, Koty w Kosmosie..."
                    className="w-full px-5 py-4 rounded-2xl bg-slate-50 border border-slate-100 focus:bg-white focus:border-purple-300 focus:ring-4 focus:ring-purple-50 transition-all outline-none text-slate-600 font-medium"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Styl i sugestie</label>
                  <input
                    type="text"
                    placeholder="np. Horror creepy, kawaii, bold and easy, mandala, fantasy..."
                    className="w-full px-5 py-4 rounded-2xl bg-slate-50 border border-slate-100 focus:bg-white focus:border-purple-300 focus:ring-4 focus:ring-purple-50 transition-all outline-none text-slate-600 font-medium"
                    value={formData.style}
                    onChange={(e) => setFormData({ ...formData, style: e.target.value })}
                  />
                  <p className="text-xs text-slate-400 mt-2 ml-1">Opisz styl, klimat lub dodaj słowa kluczowe, które pomogą AI wygenerować lepsze koncepty.</p>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-semibold text-slate-700">Liczba konceptów</label>
                    <span className="text-sm font-bold text-purple-600 bg-purple-50 px-3 py-1 rounded-full">{formData.pages}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={50}
                    value={formData.pages}
                    onChange={(e) => setFormData({ ...formData, pages: parseInt(e.target.value) })}
                    className="w-full h-2 bg-slate-100 rounded-full appearance-none cursor-pointer accent-purple-500"
                  />
                  <div className="relative h-4 mt-1">
                    {[1, 10, 25, 50].map((v) => (
                      <span
                        key={v}
                        className="absolute text-[10px] text-slate-400 font-medium -translate-x-1/2"
                        style={{ left: `${((v - 1) / 49) * 100}%` }}
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-6 bg-slate-50 rounded-3xl border border-dashed border-slate-200 mt-4">
                  <div className="flex justify-between items-center mb-6">
                    <h4 className="font-bold text-slate-800 flex items-center gap-2">
                      <Palette size={18} className="text-purple-500" /> Podsumowanie
                    </h4>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                      <span className="block text-xs text-slate-400 mb-1">Koncepty</span>
                      <span className="font-bold text-slate-700 uppercase">{formData.pages} stron</span>
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                      <span className="block text-xs text-slate-400 mb-1">Format</span>
                      <span className="font-bold text-slate-700 uppercase">8.5&quot; x 11&quot;</span>
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                      <span className="block text-xs text-slate-400 mb-1">Rodzaj</span>
                      <span className="font-bold text-slate-700 uppercase">Premium PDF</span>
                    </div>
                  </div>
                </div>

                <div className="pt-8 flex justify-end">
                  <button
                    onClick={handleGenerateConcepts}
                    disabled={!formData.title || loading}
                    className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-3 disabled:opacity-50"
                  >
                    Przejdź do Konceptów <Plus size={20} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========== KROK 2: KONCEPTY ========== */}
          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="flex justify-between items-start mb-4">
                <span className="inline-block px-3 py-1 rounded-full bg-purple-50 text-purple-600 text-[10px] font-bold tracking-wider uppercase">
                  KROK 2: KONCEPTY TREŚCI
                </span>
                {!loading && !error && concepts.length > 0 && (
                  <button
                    onClick={selectAll}
                    className="text-[10px] font-bold text-slate-400 hover:text-purple-600 transition-all uppercase tracking-widest"
                  >
                    {selectedIds.length === concepts.length ? "Odznacz wszystko" : "Zaznacz wszystko"}
                  </button>
                )}
              </div>
              <h2 className="text-3xl font-bold text-slate-900 mb-8 tracking-tight">
                Nasze propozycje dla: <span className="premium-text">{formData.title}</span>
              </h2>

              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-20 h-20 rounded-full bg-purple-50 flex items-center justify-center mb-6 relative">
                    <Sparkles size={32} className="text-purple-500 animate-pulse" />
                    <div className="absolute inset-0 border-4 border-purple-100 border-t-purple-500 rounded-full animate-spin"></div>
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">Gemini AI myśli...</h3>
                  <p className="text-slate-500 max-w-sm">
                    Projektujemy listę unikalnych scen i promptów dla Twojej kolorowanki. To może potrwać do 30 sekund.
                  </p>
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4 text-red-500">
                    <AlertCircle size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">Ups! Coś poszło nie tak</h3>
                  <p className="text-red-500/80 max-w-sm mb-6 font-medium text-sm">
                    {error}
                  </p>
                  <button
                    onClick={handleGenerateConcepts}
                    className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold transition-all flex items-center gap-2"
                  >
                    <RefreshCw size={16} /> Spróbuj ponownie
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-4">
                    {concepts.map((c) => (
                      <div
                        key={c.id}
                        className={`p-5 rounded-2xl border transition-all relative ${selectedIds.includes(c.id)
                          ? "bg-white border-purple-200 shadow-md ring-1 ring-purple-100"
                          : "bg-slate-50 border-slate-100 hover:border-slate-200"
                          }`}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <span
                            onClick={() => toggleSelect(c.id)}
                            className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold border transition-all cursor-pointer ${selectedIds.includes(c.id)
                              ? "bg-purple-600 border-purple-600 text-white"
                              : "bg-white border-slate-100 text-slate-300 hover:border-purple-300"
                              }`}
                          >
                            {c.id}
                          </span>
                          <div className="flex items-center gap-1">
                            {editingConceptId === c.id ? (
                              <button
                                onClick={saveEditConcept}
                                className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-all"
                                title="Zapisz"
                              >
                                <Save size={14} />
                              </button>
                            ) : (
                              <button
                                onClick={(e) => { e.stopPropagation(); startEditConcept(c.id, c.concept); }}
                                className="p-1.5 rounded-lg bg-slate-50 text-slate-400 hover:bg-purple-50 hover:text-purple-500 transition-all"
                                title="Edytuj"
                              >
                                <Pencil size={14} />
                              </button>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); regenerateConcept(c.id); }}
                              disabled={regeneratingId === c.id}
                              className="p-1.5 rounded-lg bg-slate-50 text-slate-400 hover:bg-orange-50 hover:text-orange-500 transition-all disabled:opacity-50"
                              title="Generuj ponownie"
                            >
                              <RotateCcw size={14} className={regeneratingId === c.id ? "animate-spin" : ""} />
                            </button>
                            <div
                              onClick={() => toggleSelect(c.id)}
                              className={`cursor-pointer transition-all ${selectedIds.includes(c.id) ? "text-purple-500" : "text-slate-200 hover:text-slate-400"}`}
                            >
                              {selectedIds.includes(c.id) ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                            </div>
                          </div>
                        </div>
                        {editingConceptId === c.id ? (
                          <textarea
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            className="w-full text-sm font-medium leading-relaxed text-slate-700 bg-white border border-purple-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-purple-100 resize-none"
                            rows={3}
                            autoFocus
                          />
                        ) : (
                          <p
                            onClick={() => toggleSelect(c.id)}
                            className={`text-sm font-medium leading-relaxed transition-all cursor-pointer ${selectedIds.includes(c.id) ? "text-slate-700" : "text-slate-400"}`}
                          >
                            {c.concept}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="pt-8 flex justify-between items-center">
                    <button onClick={() => setStep(1)} className="text-slate-400 font-bold text-sm hover:text-slate-600">
                      Wróć do edycji
                    </button>
                    <button
                      onClick={handleGenerateImages}
                      disabled={selectedIds.length === 0}
                      className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-3 disabled:opacity-50"
                    >
                      Generuj {selectedIds.length} Obrazów <ImageIcon size={20} />
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ========== KROK 3: GENEROWANIE OBRAZÓW ========== */}
          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <span className="inline-block px-3 py-1 rounded-full bg-purple-50 text-purple-600 text-[10px] font-bold tracking-wider uppercase mb-4">
                KROK 3: GENEROWANIE OBRAZÓW
              </span>
              <h2 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">
                Tworzenie stron kolorowanki
              </h2>
              <p className="text-slate-500 mb-8 text-sm">
                {isGeneratingImages
                  ? `Generuję obraz ${imageProgress.current} z ${imageProgress.total}... Każdy obraz może zająć do minuty.`
                  : `Gotowe! Wygenerowano ${completedImages.length} z ${generatedImages.length} obrazów.`
                }
              </p>

              {/* Pasek postępu */}
              <div className="mb-8">
                <div className="flex justify-between text-xs font-bold text-slate-400 mb-2">
                  <span>Postęp generowania</span>
                  <span>{completedImages.length + errorImages.length} / {generatedImages.length}</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full premium-gradient rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${generatedImages.length > 0 ? ((completedImages.length + errorImages.length) / generatedImages.length) * 100 : 0}%` }}
                  />
                </div>
              </div>

              {/* Siatka obrazów */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[500px] overflow-y-auto pr-2">
                {generatedImages.map((img) => {
                  const concept = concepts.find(c => c.id === img.conceptId);
                  return (
                    <div
                      key={img.conceptId}
                      className={`aspect-square rounded-2xl border-2 overflow-hidden relative group transition-all ${img.status === "done"
                        ? "border-emerald-200 shadow-md"
                        : img.status === "error"
                          ? "border-red-200 bg-red-50"
                          : img.status === "generating"
                            ? "border-purple-200 bg-purple-50"
                            : "border-slate-100 bg-slate-50"
                        }`}
                    >
                      {img.status === "done" && img.url && (
                        <>
                          <img
                            src={img.url}
                            alt={concept?.concept || "Kolorowanka"}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <p className="text-white text-[10px] font-medium line-clamp-2 mb-2">
                              {concept?.concept}
                            </p>
                            <button
                              onClick={() => downloadImage(img.url, `kolorowanka-${img.conceptId}`)}
                              className="w-full py-1.5 bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-lg text-white text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                            >
                              <Download size={12} /> Pobierz
                            </button>
                          </div>
                          <div className="absolute top-2 right-2">
                            <CheckCircle2 size={20} className="text-emerald-500 bg-white rounded-full" />
                          </div>
                        </>
                      )}
                      {img.status === "generating" && (
                        <div className="flex flex-col items-center justify-center h-full p-4 text-center">
                          <Loader2 size={28} className="text-purple-500 animate-spin mb-3" />
                          <p className="text-[10px] text-purple-600 font-bold">Generuję...</p>
                          <p className="text-[9px] text-slate-400 mt-1 line-clamp-2">{concept?.concept}</p>
                        </div>
                      )}
                      {img.status === "pending" && (
                        <div className="flex flex-col items-center justify-center h-full p-4 text-center">
                          <ImageIcon size={24} className="text-slate-300 mb-2" />
                          <p className="text-[10px] text-slate-400 font-medium">W kolejce</p>
                        </div>
                      )}
                      {img.status === "error" && (
                        <div className="flex flex-col items-center justify-center h-full p-4 text-center">
                          <AlertCircle size={24} className="text-red-400 mb-2" />
                          <p className="text-[10px] text-red-500 font-bold">Błąd</p>
                          <p className="text-[9px] text-red-400 mt-1">{img.error}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Przyciski nawigacji */}
              <div className="pt-8 flex justify-between items-center">
                <button
                  onClick={() => setStep(2)}
                  disabled={isGeneratingImages}
                  className="text-slate-400 font-bold text-sm hover:text-slate-600 disabled:opacity-50"
                >
                  Wróć do konceptów
                </button>
                {!isGeneratingImages && completedImages.length > 0 && (
                  <button
                    onClick={goToStep4}
                    className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-3"
                  >
                    Przejdź do PDF <Download size={20} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ========== KROK 4: SKŁAD PDF ========== */}
          {step === 4 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="flex justify-between items-start mb-4">
                <span className="inline-block px-3 py-1 rounded-full bg-purple-50 text-purple-600 text-[10px] font-bold tracking-wider uppercase">
                  KROK 4: SKŁAD PDF I KDP
                </span>
                <button
                  onClick={selectAllPdf}
                  className="text-[10px] font-bold text-slate-400 hover:text-purple-600 transition-all uppercase tracking-widest"
                >
                  {pdfSelectedIds.length === completedImages.length ? "Odznacz wszystko" : "Zaznacz wszystko"}
                </button>
              </div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">
                Składanie Twojej kolorowanki
              </h2>
              <p className="text-slate-500 mb-6 text-sm">
                Zaznacz strony, które mają znaleźć się w finalnym PDF. Pierwszy zaznaczony obraz będzie okładką.
              </p>

              {/* Siatka miniaturek z zaznaczaniem */}
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-[400px] overflow-y-auto pr-2 mb-6">
                {completedImages.map((img, index) => {
                  const concept = concepts.find(c => c.id === img.conceptId);
                  const isSelected = pdfSelectedIds.includes(img.conceptId);
                  return (
                    <div
                      key={img.conceptId}
                      onClick={() => togglePdfSelect(img.conceptId)}
                      className={`relative aspect-[3/4] rounded-xl border-2 overflow-hidden cursor-pointer group transition-all ${isSelected
                        ? "border-purple-400 shadow-lg ring-2 ring-purple-200"
                        : "border-slate-200 opacity-50 hover:opacity-80"
                        }`}
                    >
                      <img
                        src={img.url}
                        alt={concept?.concept || `Strona ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {/* Numer strony */}
                      <div className={`absolute top-1.5 left-1.5 w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-bold transition-all ${isSelected
                        ? "bg-purple-600 text-white"
                        : "bg-white/80 text-slate-400 border border-slate-200"
                        }`}>
                        {index + 1}
                      </div>
                      {/* Checkbox */}
                      <div className="absolute top-1.5 right-1.5">
                        {isSelected
                          ? <CheckCircle2 size={16} className="text-purple-500 bg-white rounded-full" />
                          : <Circle size={16} className="text-slate-300 bg-white/80 rounded-full" />
                        }
                      </div>
                      {/* Etykieta okładki */}
                      {isSelected && pdfSelectedIds[0] === img.conceptId && (
                        <div className="absolute bottom-0 left-0 right-0 bg-purple-600 text-white text-[8px] font-bold text-center py-0.5">
                          OKŁADKA
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* ===== SEKCJA OKŁADKI ===== */}
              <div className="p-6 bg-gradient-to-br from-purple-50 to-indigo-50 rounded-3xl border border-purple-100 mb-6">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <Sparkles size={18} className="text-purple-500" /> Okładka "Przed i Po"
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Wybierz ilustrację bazową. AI pokoloruje prawą połowę (styl kredek ołówkowych), lewa pozostanie jako lineart.
                </p>

                {/* Wybór obrazu na okładkę */}
                <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                  {completedImages.map((img) => (
                    <div
                      key={img.conceptId}
                      onClick={() => setSelectedCoverImageId(img.conceptId)}
                      className={`flex-shrink-0 w-16 h-16 rounded-lg border-2 overflow-hidden cursor-pointer transition-all ${selectedCoverImageId === img.conceptId
                        ? "border-purple-500 ring-2 ring-purple-200 scale-105"
                        : "border-slate-200 opacity-60 hover:opacity-100"
                        }`}
                    >
                      <img src={img.url} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleGenerateCover}
                    disabled={!selectedCoverImageId || isGeneratingCover}
                    className="premium-gradient text-white px-6 py-3 rounded-xl font-bold text-sm hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {isGeneratingCover ? (
                      <><Loader2 size={16} className="animate-spin" /> Generuję okładkę...</>
                    ) : (
                      <><Sparkles size={16} /> Generuj okładkę</>
                    )}
                  </button>
                  {coverImageUrl && (
                    <button
                      onClick={handleDownloadCover}
                      className="px-6 py-3 bg-white border border-purple-200 text-purple-600 rounded-xl font-bold text-sm hover:bg-purple-50 transition-all flex items-center gap-2"
                    >
                      <Download size={16} /> Pobierz okładkę (PNG)
                    </button>
                  )}
                </div>

                {coverError && (
                  <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-lg text-red-500 text-xs font-medium">
                    {coverError}
                  </div>
                )}

                {coverImageUrl && (
                  <div className="mt-4 rounded-2xl overflow-hidden border border-purple-200 shadow-lg">
                    <img src={coverImageUrl} alt="Okładka" className="w-full" />
                  </div>
                )}
              </div>

              {/* Podsumowanie */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 mb-6">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <span className="block text-xs text-slate-400">Zaznaczone strony</span>
                    <span className="font-bold text-lg text-slate-800">{pdfSelectedIds.length}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-400">Format</span>
                    <span className="font-bold text-lg text-slate-800">8.5&quot; × 11&quot;</span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-400">Łączne strony PDF</span>
                    <span className="font-bold text-lg text-slate-800">{pdfSelectedIds.length > 0 ? pdfSelectedIds.length * 2 + 2 : 0}</span>
                  </div>
                </div>
              </div>

              {/* Błąd PDF */}
              {pdfError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium mb-6 text-center">
                  {pdfError}
                </div>
              )}

              {/* Przyciski */}
              <div className="flex justify-between items-center">
                <button
                  onClick={() => setStep(3)}
                  className="text-slate-400 font-bold text-sm hover:text-slate-600"
                >
                  Wróć do obrazów
                </button>
                <button
                  onClick={handleDownloadPDF}
                  disabled={pdfSelectedIds.length === 0 || isGeneratingPdf}
                  className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-3 disabled:opacity-50"
                >
                  {isGeneratingPdf ? (
                    <><Loader2 size={20} className="animate-spin" /> Generuję PDF...</>
                  ) : (
                    <><Download size={20} /> Pobierz PDF ({pdfSelectedIds.length} stron)</>
                  )}
                </button>
              </div>
              <div className="pt-4 flex justify-end">
                <button
                  onClick={() => setStep(5)}
                  disabled={!pdfDownloaded}
                  className="premium-gradient text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-purple-200 hover:scale-[1.02] transition-all flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  SEO Amazon KDP <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ========== KROK 5: SEO AMAZON KDP ========== */}
          {step === 5 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <span className="inline-block px-3 py-1 rounded-full bg-purple-50 text-purple-600 text-[10px] font-bold tracking-wider uppercase mb-4">
                KROK 5: SEO AMAZON KDP
              </span>
              <h2 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">SEO Amazon KDP</h2>
              <p className="text-slate-500 mb-6 text-sm">Wygeneruj zoptymalizowane texty do listingu na Amazon KDP.</p>

              {!kdpSeo && (
                <button
                  onClick={handleGenerateKdpSeo}
                  disabled={isGeneratingKdpSeo}
                  className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] transition-all flex items-center gap-3 disabled:opacity-50 mb-6"
                >
                  {isGeneratingKdpSeo ? (<><Loader2 size={20} className="animate-spin" /> Generuję SEO...</>) : (<><FileText size={20} /> Generuj SEO KDP</>)}
                </button>
              )}

              {kdpSeoError && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium mb-6">{kdpSeoError}</div>}

              {kdpSeo && (
                <div className="space-y-4">
                  {[{ label: "Title", value: kdpSeo.title, key: "kdp-title" },
                  { label: "Subtitle", value: kdpSeo.subtitle, key: "kdp-subtitle" },
                  { label: "Description (HTML)", value: kdpSeo.description, key: "kdp-desc" },
                  ].map((item) => (
                    <div key={item.key} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-slate-400 uppercase">{item.label}</span>
                        <CopyBtn text={item.value} field={item.key} />
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{item.value}</p>
                    </div>
                  ))}

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase">7 Keywords (max 50 znaków)</span>
                      <CopyBtn text={(kdpSeo.keywords || []).join(", ")} field="kdp-keywords" />
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {(kdpSeo.keywords || []).map((kw: string, i: number) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-purple-100 text-purple-600 text-[10px] font-bold flex items-center justify-center">{i + 1}</span>
                          <span className="text-sm text-slate-700">{kw}</span>
                          <span className="text-[10px] text-slate-400 ml-auto">{kw.length}/50</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase">3 Categories</span>
                      <CopyBtn text={(kdpSeo.categories || []).join("\n")} field="kdp-cats" />
                    </div>
                    {(kdpSeo.categories || []).map((cat: string, i: number) => (
                      <p key={i} className="text-sm text-slate-700 mb-1">📂 {cat}</p>
                    ))}
                  </div>

                  <button onClick={handleGenerateKdpSeo} disabled={isGeneratingKdpSeo} className="text-purple-600 font-bold text-sm flex items-center gap-1">
                    <RefreshCw size={14} className={isGeneratingKdpSeo ? "animate-spin" : ""} /> Generuj ponownie
                  </button>
                </div>
              )}

              <div className="pt-8 flex justify-between items-center">
                <button onClick={() => setStep(4)} className="text-slate-400 font-bold text-sm hover:text-slate-600">Wróć do PDF</button>
                <button onClick={() => setStep(6)} className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] transition-all flex items-center gap-3">
                  SEO Etsy <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ========== KROK 6: SEO ETSY ========== */}
          {step === 6 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <span className="inline-block px-3 py-1 rounded-full bg-purple-50 text-purple-600 text-[10px] font-bold tracking-wider uppercase mb-4">
                KROK 6: SEO ETSY
              </span>
              <h2 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">SEO Etsy Digital Download</h2>
              <p className="text-slate-500 mb-6 text-sm">Zoptymalizowany listing na Etsy pod digital PDF.</p>

              {!etsySeo && (
                <button onClick={handleGenerateEtsySeo} disabled={isGeneratingEtsySeo}
                  className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] transition-all flex items-center gap-3 disabled:opacity-50 mb-6">
                  {isGeneratingEtsySeo ? (<><Loader2 size={20} className="animate-spin" /> Generuję...</>) : (<><ShoppingBag size={20} /> Generuj SEO Etsy</>)}
                </button>
              )}

              {etsySeoError && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium mb-6">{etsySeoError}</div>}

              {etsySeo && (
                <div className="space-y-4">
                  {[{ label: "Title (max 140 znaków)", value: etsySeo.title, key: "etsy-title" },
                  { label: "Category", value: etsySeo.category, key: "etsy-cat" },
                  { label: "Description", value: etsySeo.description, key: "etsy-desc" },
                  ].map((item) => (
                    <div key={item.key} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-slate-400 uppercase">{item.label}</span>
                        <CopyBtn text={item.value} field={item.key} />
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{item.value}</p>
                    </div>
                  ))}

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase">13 Tags (max 20 znaków)</span>
                      <CopyBtn text={(etsySeo.tags || []).join(", ")} field="etsy-tags" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(etsySeo.tags || []).map((tag: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-white border border-slate-200 rounded-full text-xs font-medium text-slate-600">{tag}</span>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase">Materials</span>
                      <CopyBtn text={(etsySeo.materials || []).join(", ")} field="etsy-mats" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(etsySeo.materials || []).map((m: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-purple-50 border border-purple-100 rounded-full text-xs font-medium text-purple-600">{m}</span>
                      ))}
                    </div>
                  </div>

                  <button onClick={handleGenerateEtsySeo} disabled={isGeneratingEtsySeo} className="text-purple-600 font-bold text-sm flex items-center gap-1">
                    <RefreshCw size={14} className={isGeneratingEtsySeo ? "animate-spin" : ""} /> Generuj ponownie
                  </button>
                </div>
              )}

              <div className="pt-8 flex justify-between items-center">
                <button onClick={() => setStep(5)} className="text-slate-400 font-bold text-sm hover:text-slate-600">Wróć do KDP</button>
                <button onClick={() => setStep(7)} className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] transition-all flex items-center gap-3">
                  Social Media <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ========== KROK 7: SOCIAL MEDIA ========== */}
          {step === 7 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <span className="inline-block px-3 py-1 rounded-full bg-purple-50 text-purple-600 text-[10px] font-bold tracking-wider uppercase mb-4">
                KROK 7: SOCIAL MEDIA
              </span>
              <h2 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">Promocja w Social Media</h2>
              <p className="text-slate-500 mb-6 text-sm">Angażujące posty z kodem rabatowym SocialMedia50.</p>

              {!socialData && (
                <button onClick={handleGenerateSocial} disabled={isGeneratingSocial}
                  className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] transition-all flex items-center gap-3 disabled:opacity-50 mb-6">
                  {isGeneratingSocial ? (<><Loader2 size={20} className="animate-spin" /> Generuję posty...</>) : (<><Share2 size={20} /> Generuj posty</>)}
                </button>
              )}

              {socialError && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium mb-6">{socialError}</div>}

              {socialData && (
                <div className="space-y-4">
                  {[
                    {
                      label: "📸 Instagram Carousel", data: socialData.instagramCarousel, key: "ig-carousel",
                      render: (d: any) => `${d.caption}\n\n${(d.hashtags || []).map((h: string) => "#" + h).join(" ")}`
                    },
                    {
                      label: "🎬 Instagram Reels / TikTok", data: socialData.instagramReels, key: "ig-reels",
                      render: (d: any) => `${d.caption}\n\n${(d.hashtags || []).map((h: string) => "#" + h).join(" ")}`
                    },
                    {
                      label: "🐦 Twitter / X", data: socialData.twitter, key: "twitter",
                      render: (d: any) => d.text
                    },
                    {
                      label: "👥 Facebook", data: socialData.facebook, key: "facebook",
                      render: (d: any) => d.text
                    },
                    {
                      label: "📌 Pinterest", data: socialData.pinterest, key: "pinterest",
                      render: (d: any) => `Title: ${d.pinTitle}\n\nDescription: ${d.pinDescription}`
                    },
                  ].map((section) => section.data && (
                    <details key={section.key} className="group">
                      <summary className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer hover:bg-purple-50 transition-all">
                        <span className="font-bold text-sm text-slate-700">{section.label}</span>
                        <div className="flex items-center gap-2">
                          <CopyBtn text={section.render(section.data)} field={section.key} />
                          <ChevronRight size={16} className="text-slate-400 group-open:rotate-90 transition-transform" />
                        </div>
                      </summary>
                      <div className="p-4 mt-2 bg-white rounded-2xl border border-slate-100">
                        <p className="text-sm text-slate-700 whitespace-pre-wrap">{section.render(section.data)}</p>
                      </div>
                    </details>
                  ))}

                  <button onClick={handleGenerateSocial} disabled={isGeneratingSocial} className="text-purple-600 font-bold text-sm flex items-center gap-1">
                    <RefreshCw size={14} className={isGeneratingSocial ? "animate-spin" : ""} /> Generuj ponownie
                  </button>
                </div>
              )}

              <div className="pt-8 flex justify-between items-center">
                <button onClick={() => setStep(6)} className="text-slate-400 font-bold text-sm hover:text-slate-600">Wróć do Etsy</button>
                <button onClick={() => setStep(8)} className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] transition-all flex items-center gap-3">
                  Eksport ZIP <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ========== KROK 8: EKSPORT ZIP ========== */}
          {step === 8 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <span className="inline-block px-3 py-1 rounded-full bg-purple-50 text-purple-600 text-[10px] font-bold tracking-wider uppercase mb-4">
                KROK 8: KOPIA ZAPASOWA
              </span>
              <h2 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">Eksport Projektu (ZIP)</h2>
              <p className="text-slate-500 mb-6 text-sm">Pobierz kompletną kopię zapasową projektu.</p>

              <div className="space-y-3 mb-8">
                {[
                  { folder: "1_Produkt_Gotowy_do_Druku", desc: "Okładka + wybrane strony PNG", ready: completedImages.length > 0 },
                  { folder: "2_Pojedyncze_Grafiki", desc: `${completedImages.length} zaakceptowanych grafik`, ready: completedImages.length > 0 },
                  { folder: "3_SEO_Platformy_Sprzedazowe", desc: "SEO KDP + Etsy", ready: !!kdpSeo || !!etsySeo },
                  { folder: "4_Promocja_Social_Media", desc: "Posty na 5 platform", ready: !!socialData },
                  { folder: "5_A_Plus_Content_Amazon", desc: "Banery A+ (wkrótce)", ready: false },
                ].map((f) => (
                  <div key={f.folder} className={`flex items-center gap-3 p-4 rounded-2xl border ${f.ready ? "bg-emerald-50 border-emerald-200" : "bg-slate-50 border-slate-100"}`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${f.ready ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400"}`}>
                      {f.ready ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-700">📂 {f.folder}</p>
                      <p className="text-xs text-slate-400">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={handleDownloadZip}
                disabled={isGeneratingZip || completedImages.length === 0}
                className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] transition-all flex items-center gap-3 disabled:opacity-50"
              >
                {isGeneratingZip ? (<><Loader2 size={20} className="animate-spin" /> Pakuję ZIP...</>) : (<><Archive size={20} /> Pobierz Kopię Zapasową (ZIP)</>)}
              </button>

              <div className="pt-8 flex justify-between items-center">
                <button onClick={() => setStep(7)} className="text-slate-400 font-bold text-sm hover:text-slate-600">Wróć do Social Media</button>
                <button onClick={() => setStep(9)} className="text-purple-600 font-bold text-sm hover:text-purple-800 flex items-center gap-1">
                  A+ Content <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ========== KROK 9: A+ CONTENT ========== */}
          {step === 9 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <span className="inline-block px-3 py-1 rounded-full bg-purple-50 text-purple-600 text-[10px] font-bold tracking-wider uppercase mb-4">
                KROK 9: A+ CONTENT
              </span>
              <h2 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">Banery A+ Content (KDP)</h2>
              <p className="text-slate-500 mb-6 text-sm">Banery sprzedażowe 970x600px do wizualnej oferty na Amazon.</p>

              {!heroBannerUrl && (
                <button
                  onClick={generateBanners}
                  disabled={isGeneratingBanners || completedImages.length < 3}
                  className="premium-gradient text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-purple-200 hover:scale-[1.02] transition-all flex items-center gap-3 disabled:opacity-50 mb-6"
                >
                  {isGeneratingBanners ? (<><Loader2 size={20} className="animate-spin" /> Generuję banery...</>) : (<><LayoutGrid size={20} /> Generuj Banery A+</>)}
                </button>
              )}

              {completedImages.length < 3 && !heroBannerUrl && (
                <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 p-3 rounded-xl mb-4">⚠️ Potrzebujesz minimum 3 wygenerowane obrazy, aby stworzyć banery A+. Wróć do kroku 3.</p>
              )}

              {heroBannerUrl && (
                <div className="space-y-8">
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-bold text-slate-700">🎯 Baner 1: Hero</h3>
                      <button onClick={() => downloadBanner(heroBannerUrl, `${formData.title} - Hero Banner.jpg`)}
                        className="text-sm font-bold text-purple-600 flex items-center gap-1 hover:text-purple-800">
                        <Download size={14} /> Pobierz JPG
                      </button>
                    </div>
                    <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-lg">
                      <img src={heroBannerUrl} alt="Hero Banner" className="w-full" />
                    </div>
                    <p className="text-xs text-slate-400 mt-2">970 × 600 px, JPG, RGB</p>
                  </div>

                  {interiorBannerUrl && (
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-slate-700">📖 Baner 2: Wnętrze</h3>
                        <button onClick={() => downloadBanner(interiorBannerUrl, `${formData.title} - Interior Banner.jpg`)}
                          className="text-sm font-bold text-purple-600 flex items-center gap-1 hover:text-purple-800">
                          <Download size={14} /> Pobierz JPG
                        </button>
                      </div>
                      <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-lg">
                        <img src={interiorBannerUrl} alt="Interior Banner" className="w-full" />
                      </div>
                      <p className="text-xs text-slate-400 mt-2">970 × 600 px, JPG, RGB</p>
                    </div>
                  )}

                  <button onClick={() => { setHeroBannerUrl(null); setInteriorBannerUrl(null); generateBanners(); }}
                    disabled={isGeneratingBanners}
                    className="text-purple-600 font-bold text-sm flex items-center gap-1">
                    <RefreshCw size={14} className={isGeneratingBanners ? "animate-spin" : ""} /> Generuj ponownie
                  </button>
                </div>
              )}

              <div className="pt-8">
                <button onClick={() => setStep(8)} className="text-slate-400 font-bold text-sm hover:text-slate-600">Wróć do Eksportu</button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Footer */}
      <footer className="mt-12 text-center text-slate-400 text-xs border-t border-slate-100 pt-8 pb-12">
        <p>&copy; 2026 ColoringBook.ai by Bartłomiej Żubkowski Logic. Wszystkie prawa zastrzeżone.</p>
      </footer>
    </main>
  );
}

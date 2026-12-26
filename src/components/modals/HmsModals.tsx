"use client";
import { EmergencyForm } from "./EmergencyForm";
import { selectChatTopic } from "@/lib/useWhatsApp";
import dynamic from "next/dynamic";

import {
  createContext,
  ReactNode,
  useCallback,
  useRef,
  useContext,
  useEffect,
  useState,
} from "react";
import { X } from "lucide-react";
const loading = () => (
  <p role="status" className="p-4">
    Loading form...
  </p>
);
const AppointmentForm = dynamic(
  () => import("./RequestForm"),
  { loading },
);
const AdmissionForm = dynamic(
  () => import("./ModalForms").then((m) => m.AdmissionForm),
  { loading },
);

const FertilityForm = dynamic(
  () => import("./ModalForms").then(m => m.FertilityForm), { loading },
);
const PartnerEnquiryForm = dynamic(
  () => import("./PartnerEnquiryModal"),
  { loading },
);

type ModalType = "emergency" | "ivf" | "ivf-preview" | "appointment" | "admission" | "lab" | "partner-enquiry" | null;
type ModalContextValue = {
  openModal: (type: Exclude<ModalType, null>, doctorId?: string, serviceId?: string, section?: string) => void;
  openPartnerEnquiry: () => void;
};

const ModalContext = createContext<ModalContextValue | null>(null);

export function useHmsModals(): ModalContextValue {
  const context = useContext(ModalContext);
  if (!context) throw new Error("useHmsModals must be used inside HmsModals");
  return context;
}

type HmsModalsProps = { children: ReactNode };

export function ReportEntry() {
  const { openModal } = useHmsModals();
  const opened = useRef(false);
  useEffect(() => {
    if (!opened.current) openModal("lab");
    opened.current = true;
  }, [openModal]);
  return <button className="btn-primary" onClick={() => openModal("lab")}>Request lab report</button>;
}

export default function HmsModals({ children }: HmsModalsProps) {
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [sourceSection, setSourceSection] = useState("hero");
  const [selectedService, setSelectedService] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const closeTimer = useRef<number | null>(null);
  const openModal = (type: Exclude<ModalType, null>, doctorId?: string, serviceId?: string, section?: string) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setIsClosing(false);
    setSourceSection(
      section ||
        (type === "ivf"
          ? "ivf"
          : doctorId
            ? "doctor"
            : serviceId?.startsWith("package:")
              ? "packages"
              : serviceId
                ? "specialities"
                : "general"),
    );
    setSelectedService(type === "ivf" ? "ivf" : (serviceId ?? ""));
    setSelectedDoctor(doctorId ?? "");
    if (type === "appointment") selectChatTopic(doctorId ? { doctorId } : "opd");
    else if (type === "ivf") selectChatTopic("ivf");
    else selectChatTopic("general");
    setActiveModal(type === "ivf" ? "appointment" : type);
  };
  const openPartnerEnquiry = useCallback(() => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setIsClosing(false);
    setActiveModal("partner-enquiry");
  }, []);
  // Preserve link fallback for new tabs and pre-hydration clicks.
  useEffect(() => {
    function reportClick(event: MouseEvent) {
      if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (!(event.target instanceof Element && event.target.closest('a[href="/patient?tab=reports"]'))) return;
      event.preventDefault();
      openModal("lab");
    }
    document.addEventListener("click", reportClick, true);
    return () => document.removeEventListener("click", reportClick, true);
  }, []);
  // Native hero links retain the requested form if tapped before hydration.
  useEffect(() => {
    const requested = window.location.hash.slice(1);
    if (requested === "open-partner-enquiry") {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      setActiveModal("partner-enquiry");
      return;
    }
    for (const form of ["appointment", "admission"] as const) {
      if (requested !== "open-" + form) continue;
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      selectChatTopic(form === "appointment" ? "opd" : "general");
      setActiveModal(form);
      break;
    }
  }, []);

  const closeModal = useCallback(() => {
    if (!activeModal || closeTimer.current) return;
    setIsClosing(true);
    closeTimer.current = window.setTimeout(() => {
      setActiveModal(null);
      setIsClosing(false);
      closeTimer.current = null;
    }, 200);
  }, [activeModal]);

  useEffect(
    () => () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!activeModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [activeModal, closeModal]);

  return (
    <ModalContext.Provider value={{ openModal, openPartnerEnquiry }}>
      {children}
      {activeModal && (
        <ModalShell
          compact={activeModal === "emergency"}
          wide={activeModal === "partner-enquiry"}
          onClose={closeModal}
          isOpen={!isClosing}
        >
          {activeModal === "emergency" && <EmergencyForm onClose={closeModal} adminTest={sourceSection === "admin-test"} />}
          {activeModal === "lab" && <AppointmentForm lab onClose={closeModal} />}
          {activeModal === "appointment" && (
            <AppointmentForm
              sourceSection={sourceSection}
              serviceId={selectedService}
              initialDoctor={selectedDoctor}
              onClose={closeModal}
            />
          )}
          {(activeModal === "ivf" || activeModal === "ivf-preview") &&
            <FertilityForm preview={activeModal === "ivf-preview"} />}
          {activeModal === "admission" && <AdmissionForm />}
          {activeModal === "partner-enquiry" && <PartnerEnquiryForm onClose={closeModal} />}
        </ModalShell>
      )}
    </ModalContext.Provider>
  );
}

function ModalShell({
  compact,
  wide = false,
  children,
  onClose,
  isOpen,
}: {
  compact: boolean;
  wide?: boolean;
  children: ReactNode;
  onClose: () => void;
  isOpen: boolean;
}) {
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const trigger = document.activeElement;
    const dialog = dialogRef.current;
    const firstFocusable = dialog?.querySelector<HTMLElement>(
      "button, input, select, textarea, a[href]",
    );
    firstFocusable?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]",
        ),
      ).filter(el => el.getClientRects().length);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialog.contains(document.activeElement)) { event.preventDefault(); first.focus(); }
      else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    return () => {
      document.removeEventListener("keydown", trapFocus);
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px] transition-opacity duration-200 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-heading"
        className={`dialog-panel relative w-full ${compact ? "max-w-[460px] !p-4 sm:!p-5" : wide ? "max-w-2xl !p-0" : "max-w-xl"} max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl transition-[opacity,transform] duration-200 ease-out ${isOpen ? "animate-modalIn scale-100 opacity-100" : "scale-95 opacity-0"}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-2 top-2 grid size-11 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
        >
          <X size={20} />
        </button>
        {children}
      </section>
    </div>
  );
}

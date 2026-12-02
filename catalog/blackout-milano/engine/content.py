"""Blackout Milano — narrative content for the Control Room (Milestone 2).

Purely presentational data (incident briefings, strategy labels, score
rationale). Transcribed verbatim from specs/blackout-milano/GAME-DESIGN.md so
the UI never invents copy. This module must not contain any scoring logic —
that lives in decision_matrix.py, model.py and judge.py.
"""
from __future__ import annotations

from typing import Dict, TypedDict


class OptionContent(TypedDict):
    label: str
    motivo: str


class RoundContent(TypedDict):
    title: str
    workload: str
    incident: str
    options: Dict[str, OptionContent]


ROUND_CONTENT: Dict[str, RoundContent] = {
    "round_1": {
        "title": "The Data Storm",
        "workload": "Eventstream, Eventhouse",
        "incident": (
            "Ventottomila eventi al secondo, 7% di duplicati e timestamp prodotti da due "
            "fornitori diversi. È obbligatorio poter ricostruire la sequenza dell'incidente "
            "dopo la crisi."
        ),
        "options": {
            "A": {
                "label": "Normalizzare e deduplicare prima della persistenza operativa",
                "motivo": "Migliora subito qualità e consumo, ma può rimuovere prove.",
            },
            "B": {
                "label": "Conservare tutto il grezzo e costruire una vista operativa derivata",
                "motivo": "Soddisfa il requisito di ricostruzione completa, ma consuma più capacità.",
            },
            "C": {
                "label": "Aggregare ogni dieci secondi, mantenendo il dettaglio solo per gli asset critici",
                "motivo": "Mantiene la control room reattiva, ma limita l'analisi forense.",
            },
        },
    },
    "round_2": {
        "title": "Phantom Blackout",
        "workload": "Eventhouse, KQL Queryset",
        "incident": (
            "Tre quartieri segnalano un calo di tensione. I sistemi degli ospedali non "
            "confermano il problema. Alcuni sensori potrebbero essere guasti o in ritardo."
        ),
        "options": {
            "A": {
                "label": "Usare temporaneamente la sorgente più coerente negli ultimi dieci minuti",
                "motivo": "È rapida, ma trasforma una correlazione recente in un'autorità non verificata.",
            },
            "B": {
                "label": "Pesare ogni misura in base all'affidabilità storica del sensore",
                "motivo": "È sofisticata, ma l'affidabilità storica è stata contaminata dai primi minuti della crisi.",
            },
            "C": {
                "label": "Confermare l'anomalia quando due sorgenti indipendenti concordano nella stessa finestra temporale",
                "motivo": "Riduce la dipendenza da una singola sorgente.",
            },
        },
    },
    "round_3": {
        "title": "Recovery Under Pressure",
        "workload": "Data Factory (dimostrativo, non bloccante)",
        "incident": (
            "Una linea alimenta contemporaneamente un ospedale, una stazione della "
            "metropolitana e due quartieri. Riattivare troppo velocemente tutti i carichi "
            "può causare un secondo blackout."
        ),
        "options": {
            "A": {
                "label": "Ripristino progressivo partendo dagli asset con più dipendenze",
                "motivo": "Riduce la probabilità di un nuovo effetto cascata.",
            },
            "B": {
                "label": "Ripristino parallelo dei tre quartieri più colpiti",
                "motivo": "Ripristina rapidamente molti utenti, ma produce un picco pericoloso.",
            },
            "C": {
                "label": "Stabilizzazione dei servizi critici e rinvio dei carichi non essenziali",
                "motivo": "Protegge i servizi critici, ma lascia irrisolte alcune dipendenze di rete.",
            },
        },
    },
    "round_4": {
        "title": "The Last Megawatts",
        "workload": "Lakehouse (precomputato, nessuna sessione Spark live)",
        "incident": (
            "La produzione residua non basta per tutti. Il Lakehouse contiene dipendenze, "
            "priorità e storico degli incidenti."
        ),
        "options": {
            "A": {
                "label": "Massimizzare il numero totale di cittadini nuovamente serviti",
                "motivo": "Produce un risultato visibile, ma può alimentare asset fragili.",
            },
            "B": {
                "label": "Garantire prima i servizi con maggiore criticità",
                "motivo": "Protegge gli asset essenziali, ma non sempre riduce la causa del guasto.",
            },
            "C": {
                "label": "Minimizzare la probabilità di un secondo blackout",
                "motivo": "Considera le dipendenze e protegge il sistema nel suo complesso.",
            },
        },
    },
    "boss": {
        "title": "Ninety Seconds",
        "workload": "Activator (dimostrativo, non bloccante)",
        "incident": (
            "La capacità supera l'85%, la frequenza torna instabile e due ospedali "
            "dipendono dalla stessa linea. Restano 90 secondi narrativi."
        ),
        "options": {
            "A": {
                "label": "Eseguire automaticamente l'intero piano di contenimento",
                "motivo": "È veloce, ma include operazioni ad alto impatto basate su dati ancora imperfetti.",
            },
            "B": {
                "label": "Eseguire automaticamente solo le azioni reversibili e preparare le altre",
                "motivo": "Combina velocità e controllo del danno.",
            },
            "C": {
                "label": "Generare la raccomandazione e richiedere conferma umana per ogni azione",
                "motivo": "Mantiene controllo umano completo, ma rischia di superare la finestra disponibile.",
            },
        },
    },
}

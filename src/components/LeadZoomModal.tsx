import React, { useState } from 'react';
import { LEAD_DESCRIPTIONS } from '../ecg/catalog';
import { EcgRecording, LeadName } from '../ecg/types';
import { EcgPaperCanvas } from './EcgPaperCanvas';

interface LeadZoomModalProps {
  lead: LeadName;
  recording: EcgRecording;
  normalBaseline: EcgRecording;
  theme: 'paper' | 'monitor';
  onClose: () => void;
}

export const LeadZoomModal: React.FC<LeadZoomModalProps> = ({
  lead,
  recording,
  normalBaseline,
  theme,
  onClose,
}) => {
  const [showGhost, setShowGhost] = useState(false);
  const [calipersOn, setCalipersOn] = useState(true);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Zoomed Lead ${lead}`}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge badge-blue">2.5× Lead Magnifier</span>
            <h3>Lead {lead}</h3>
            <p className="muted-text">{LEAD_DESCRIPTIONS[lead]}</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close zoom modal">
            ✕ Close
          </button>
        </div>

        <div className="modal-toolbar">
          <button
            type="button"
            className={`btn btn-sm ${calipersOn ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setCalipersOn((v) => !v)}
          >
            {calipersOn ? '✓ Calipers Active' : 'Enable Calipers'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${showGhost ? 'btn-teal' : 'btn-outline'}`}
            onClick={() => setShowGhost((v) => !v)}
          >
            {showGhost ? '✓ Comparing Normal Sinus (Teal)' : 'Overlay Normal Sinus Beat'}
          </button>
        </div>

        <EcgPaperCanvas
          recording={recording}
          layout="single"
          singleLead={lead}
          singleWindowSec={[0.15, 3.35]}
          ghostRecording={showGhost ? normalBaseline : null}
          theme={theme}
          calipersEnabled={calipersOn}
        />

        <div className="modal-footer-note">
          <span>
            1 small box = <strong>40 ms</strong> (0.04 s) × <strong>1 mm</strong> (0.1 mV) · 1 large box ={' '}
            <strong>200 ms</strong> (0.20 s) × <strong>5 mm</strong> (0.5 mV)
          </span>
        </div>
      </div>
    </div>
  );
};

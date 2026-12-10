'use client';

import dynamic from 'next/dynamic';

const EditEventModal = dynamic(() => import('./EditEventModal'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg" aria-label="Loading editor" />
    </div>
  ),
});

export default EditEventModal;

/** Petits dessins des graphiques, repris de l'ancien site aux couleurs du nouveau. */
import type { ReactNode } from 'react';

export const DESSINS = {
  'b-gab': (
    <>
      <rect x="18" y="8" width="60" height="80" rx="6" fill="#17a067"/>
      <rect x="26" y="17" width="44" height="26" rx="2" fill="#bfe6f2"/>
      <path d="M31 25h22M31 33h14" stroke="#2b1a2e" strokeWidth="3"/>
      <g fill="#fff3dc">
      <rect x="26" y="50" width="7" height="6"/>
      <rect x="36" y="50" width="7" height="6"/>
      <rect x="46" y="50" width="7" height="6"/>
      <rect x="26" y="59" width="7" height="6"/>
      <rect x="36" y="59" width="7" height="6"/>
      <rect x="46" y="59" width="7" height="6"/>
      </g>
      <rect x="59" y="50" width="11" height="4" fill="#2b1a2e"/>
      <rect x="26" y="71" width="44" height="5" fill="#2b1a2e"/>
      <path d="M32 74h32v16H32z" fill="#f5b32a"/>
      <circle cx="48" cy="82" r="4" fill="#ef7d1a"/>
    </>
  ),
  'b-pieces': (
    <>
      <g stroke="#a94f10" strokeWidth="2" fill="#f2a541">
      <ellipse cx="24" cy="80" rx="17" ry="7"/>
      <ellipse cx="60" cy="80" rx="17" ry="7"/>
      <ellipse cx="60" cy="71" rx="17" ry="7"/>
      <ellipse cx="60" cy="62" rx="17" ry="7"/>
      <ellipse cx="60" cy="53" rx="17" ry="7"/>
      <ellipse cx="60" cy="44" rx="17" ry="7"/>
      <ellipse cx="60" cy="35" rx="17" ry="7"/>
      </g>
      <path d="M60 26C60 14 68 10 78 10c0 11-7 17-18 16zM60 28C58 19 51 16 43 17c1 9 8 13 17 11z" fill="#17a067"/>
    </>
  ),
  'b-coffre': (
    <>
      <rect x="10" y="12" width="76" height="68" rx="6" fill="#2563b8"/>
      <rect x="18" y="20" width="60" height="52" rx="3" fill="#dfe6f0"/>
      <path d="M20 80h12v8H20zM64 80h12v8H64z" fill="#2563b8"/>
      <circle cx="50" cy="46" r="16" fill="#ef7d1a"/>
      <path d="M50 26v40M30 46h40M36 32l28 28M64 32L36 60" stroke="#2b1a2e" strokeWidth="3"/>
      <circle cx="50" cy="46" r="6" fill="#fff3dc"/>
      <path d="M18 30h5v8h-5zM18 54h5v8h-5z" fill="#2b1a2e"/>
    </>
  ),
  'b-route': (
    <>
      <rect x="4" y="10" width="88" height="78" rx="8" fill="#bfe6f2"/>
      <circle cx="72" cy="27" r="9" fill="#f2a541"/>
      <path d="M4 58q22-16 44-4t44-6v32a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8z" fill="#17a067"/>
      <path d="M34 88Q40 68 52 56h6Q58 72 66 88z" fill="#2563b8"/>
      <path d="M50 84l2-8M54 70l1-6" stroke="#fff3dc" strokeWidth="2.5"/>
      <path d="M20 62V38" stroke="#7a4a26" strokeWidth="4"/>
      <path d="M20 40Q8 32 6 44 14 38 20 40 14 26 6 28 18 28 20 40 24 24 34 28 24 32 20 40 32 34 35 46 28 38 20 40z" fill="#066048"/>
    </>
  ),
  'b-agence': (
    <>
      <path d="M8 88V36L48 14l40 22v52z" fill="#f5b32a"/>
      <path d="M4 38L48 12l44 26v6H4z" fill="#ef7d1a"/>
      <circle cx="48" cy="31" r="6" fill="#fff3dc"/>
      <g fill="#fff3dc">
      <path d="M16 48h9v36h-9zM71 48h9v36h-9z"/>
      </g>
      <rect x="34" y="50" width="28" height="38" fill="#2b1a2e"/>
      <path d="M36 53h11v35H36zM49 53h11v35H49z" fill="#bfe6f2"/>
      <path d="M4 84h92v6H4z" fill="#2563b8"/>
    </>
  ),
  'b-carte': (
    <>
      <rect x="8" y="30" width="72" height="46" rx="6" transform="rotate(-10 44 53)" fill="#2563b8"/>
      <g transform="rotate(6 50 56)">
      <rect x="14" y="36" width="72" height="46" rx="6" fill="#17a067"/>
      <rect x="22" y="48" width="15" height="12" rx="2" fill="#f2a541"/>
      <path d="M22 70h34" stroke="#fff3dc" strokeWidth="4"/>
      <circle cx="74" cy="70" r="6" fill="#ef7d1a"/>
      </g>
    </>
  ),
  'b-loupe': (
    <>
      <path d="M12 8h46l12 12v68H12z" fill="#fff3dc"/>
      <path d="M22 28h32M22 40h34M22 52h20M22 64h16" stroke="#2563b8" strokeWidth="4"/>
      <circle cx="60" cy="58" r="17" fill="#bfe6f2" stroke="#2b1a2e" strokeWidth="5"/>
      <path d="M52 58l6 6 11-12" fill="none" stroke="#17a067" strokeWidth="5"/>
      <path d="M73 71l15 16" stroke="#ef7d1a" strokeWidth="8" strokeLinecap="round"/>
    </>
  ),
  'p-croix': (
    <>
      <path d="M10 14h10v64H10z" fill="#2563b8"/>
      <path d="M20 22h12v8H20z" fill="#2563b8"/>
      <rect x="32" y="8" width="56" height="56" rx="10" fill="#2b1a2e"/>
      <path d="M52 16h16v12h12v16H68v12H52V44H40V28h12z" fill="#1fb585"/>
      <path d="M4 78h26v8H4z" fill="#d98a4e"/>
    </>
  ),
  'p-mortier': (
    <>
      <path d="M52 40L78 8l9 7-24 31z" fill="#ef7d1a"/>
      <path d="M10 38h76v10H10z" fill="#066048"/>
      <path d="M16 48h64q-2 26-20 30v6h12v6H24v-6h12v-6Q18 74 16 48z" fill="#17a067"/>
      <path d="M26 54q2 12 10 17" fill="none" stroke="#9fe0ca" strokeWidth="4" strokeLinecap="round"/>
      <path d="M34 38C24 32 22 22 24 14c10 3 15 11 14 24z" fill="#1fb585"/>
    </>
  ),
  'p-gens': (
    <>
      <circle cx="24" cy="30" r="11" fill="#6b4226"/>
      <path d="M12 28q0-13 12-13t12 13z" fill="#ef7d1a"/>
      <path d="M6 86q0-42 18-42t18 42z" fill="#f2a541"/>
      <circle cx="72" cy="26" r="11" fill="#8a5a3a"/>
      <path d="M61 25q0-12 11-12t11 12z" fill="#2b1a2e"/>
      <path d="M54 86q0-46 18-46t18 46z" fill="#2563b8"/>
      <circle cx="48" cy="50" r="8" fill="#6b4226"/>
      <path d="M36 86q0-26 12-26t12 26z" fill="#1fb585"/>
    </>
  ),
  'p-camion': (
    <>
      <path d="M4 26h54v44H4z" fill="#fff3dc"/>
      <path d="M58 38h18l16 18v14H58z" fill="#17a067"/>
      <path d="M64 44h10l9 11H64z" fill="#bfe6f2"/>
      <path d="M25 33h12v9h9v12h-9v9H25v-9h-9V42h9z" fill="#1fb585"/>
      <g fill="#2b1a2e">
      <circle cx="22" cy="72" r="10"/>
      <circle cx="74" cy="72" r="10"/>
      </g>
      <g fill="#dfe6f0">
      <circle cx="22" cy="72" r="4"/>
      <circle cx="74" cy="72" r="4"/>
      </g>
    </>
  ),
  'p-flacon': (
    <>
      <path d="M14 10h30v12H14z" fill="#2b1a2e"/>
      <path d="M10 22h38v62a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#ef7d1a"/>
      <path d="M10 40h38v30H10z" fill="#fff3dc"/>
      <path d="M25 45h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill="#17a067"/>
      <g transform="rotate(-35 70 66)">
      <rect x="50" y="56" width="40" height="19" rx="9.500" fill="#bfe6f2"/>
      <path d="M70 56h10.500a9.500 9.500 0 0 1 0 19H70z" fill="#3f6fd0"/>
      </g>
      <circle cx="66" cy="34" r="9" fill="#f2a541"/>
      <path d="M60 34h12" stroke="#a94f10" strokeWidth="2.500"/>
    </>
  ),
  'p-lune': (
    <>
      <rect x="6" y="6" width="84" height="84" rx="12" fill="#22325a"/>
      <path d="M58 18a26 26 0 1 0 18 40A24 24 0 0 1 58 18z" fill="#f7d98a"/>
      <g fill="#fff3dc">
      <circle cx="74" cy="22" r="2.500"/>
      <circle cx="82" cy="38" r="2"/>
      <circle cx="20" cy="24" r="2"/>
      <circle cx="26" cy="76" r="2.500"/>
      </g>
      <path d="M64 60h10v7h7v10h-7v7H64v-7h-7V67h7z" fill="#1fb585"/>
    </>
  ),
  'p-ordonnance': (
    <>
      <path d="M14 6h52l14 14v70H14z" fill="#fff3dc"/>
      <path d="M24 14h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill="#17a067"/>
      <path d="M44 24h24M24 46h44M24 57h36M24 68h24" stroke="#2563b8" strokeWidth="4"/>
      <circle cx="68" cy="74" r="16" fill="#17a067"/>
      <path d="M60 74l6 6 11-12" fill="none" stroke="#fff" strokeWidth="5"/>
    </>
  ),
  's-caddie': (
    <>
      <path d="M6 14h12l10 46h46" fill="none" stroke="#2b1a2e" strokeWidth="6" strokeLinejoin="round"/>
      <path d="M20 24h66l-9 30H27z" fill="#17a067"/>
      <path d="M38 24l4 30M54 24v30M70 24l-4 30M23 38h58" stroke="#bfe6f2" strokeWidth="3"/>
      <path d="M34 24q-2-16 10-16t10 16z" fill="#ef7d1a"/>
      <path d="M58 24V10h14v14z" fill="#f2a541"/>
      <circle cx="36" cy="76" r="8" fill="#ef7d1a"/>
      <circle cx="68" cy="76" r="8" fill="#ef7d1a"/>
    </>
  ),
  's-panier': (
    <>
      <path d="M20 44Q20 12 48 12t28 32" fill="none" stroke="#7a4a26" strokeWidth="6"/>
      <circle cx="34" cy="38" r="12" fill="#ef7d1a"/>
      <circle cx="58" cy="36" r="13" fill="#17a067"/>
      <path d="M42 40q2-22 12-26 4 14-2 28z" fill="#f2c94c"/>
      <path d="M8 42h80l-9 44H17z" fill="#f5b32a"/>
      <path d="M12 56h72M15 70h66M32 42l4 44M48 42v44M64 42l-4 44" stroke="#a9682c" strokeWidth="3"/>
    </>
  ),
  's-etiquette': (
    <>
      <path d="M8 12h40l40 40-36 36L8 48z" fill="#ef7d1a"/>
      <circle cx="25" cy="29" r="7" fill="#fff3dc"/>
      <g transform="rotate(45 52 54)" fill="#fff3dc">
      <path d="M34 46h36v5H34zM34 57h36v5H34z"/>
      </g>
    </>
  ),
  's-carton': (
    <>
      <path d="M8 78h80v8H8z" fill="#7a4a26"/>
      <path d="M14 86h8v6h-8zM44 86h8v6h-8zM74 86h8v6h-8z" fill="#7a4a26"/>
      <path d="M12 46h34v32H12zM50 46h34v32H50z" fill="#f5b32a"/>
      <path d="M30 12h36v32H30z" fill="#d98a4e"/>
      <path d="M25 46h8v12h-8zM63 46h8v12h-8zM44 12h8v12h-8z" fill="#fff3dc"/>
    </>
  ),
  's-magasin': (
    <>
      <path d="M10 40h76v48H10z" fill="#fff3dc"/>
      <path d="M6 14h84v18H6z" fill="#3f6fd0"/>
      <path d="M6 32h14v10a7 7 0 0 1-14 0zM34 32h14v10a7 7 0 0 1-14 0zM62 32h14v10a7 7 0 0 1-14 0z" fill="#ef7d1a"/>
      <path d="M20 32h14v10a7 7 0 0 1-14 0zM48 32h14v10a7 7 0 0 1-14 0zM76 32h14v10a7 7 0 0 1-14 0z" fill="#fff"/>
      <path d="M18 56h28v22H18z" fill="#bfe6f2"/>
      <path d="M54 56h22v32H54z" fill="#17a067"/>
      <circle cx="71" cy="73" r="2.500" fill="#fff3dc"/>
    </>
  ),
  's-sac': (
    <>
      <path d="M34 32V22a14 14 0 0 1 28 0v10" fill="none" stroke="#2b1a2e" strokeWidth="5"/>
      <path d="M16 30h64l6 58H10z" fill="#17a067"/>
      <path d="M48 44q14 0 14 14 0 20-14 20T34 58q0-14 14-14z" fill="#f2a541"/>
      <path d="M48 46q-8-8-14-6 4 8 14 6zM48 46q8-8 14-6-4 8-14 6z" fill="#066048"/>
      <path d="M40 54l16 16M56 54L40 70" stroke="#a94f10" strokeWidth="2.500"/>
    </>
  ),
  's-ticket': (
    <>
      <path d="M22 6h52v80l-9-7-8 7-9-7-9 7-9-7-9 7z" fill="#fff3dc" stroke="#2563b8" strokeWidth="3"/>
      <path d="M32 22h32M32 34h20M32 46h26M32 58h16" stroke="#2563b8" strokeWidth="4"/>
      <circle cx="68" cy="66" r="16" fill="#17a067"/>
      <path d="M60 66l6 6 11-12" fill="none" stroke="#fff" strokeWidth="5"/>
    </>
  ),
  's-route': (
    <>
      <path d="M4 30h52v38H4z" fill="#ef7d1a"/>
      <path d="M12 38h36v8H12zM12 52h22v6H12z" fill="#fff3dc"/>
      <path d="M56 40h18l18 16v12H56z" fill="#2563b8"/>
      <path d="M62 46h10l10 10H62z" fill="#bfe6f2"/>
      <g fill="#2b1a2e">
      <circle cx="20" cy="70" r="10"/>
      <circle cx="74" cy="70" r="10"/>
      </g>
      <g fill="#dfe6f0">
      <circle cx="20" cy="70" r="4"/>
      <circle cx="74" cy="70" r="4"/>
      </g>
    </>
  ),
  'h-batiment': (
    <>
      <path d="M8 38h80v50H8z" fill="#fff3dc"/>
      <path d="M28 12h40v76H28z" fill="#fff"/>
      <path d="M28 12h40v8H28z" fill="#17a067"/>
      <path d="M40 26h5v6h6v-6h5v20h-5v-8h-6v8h-5z" fill="#3f6fd0"/>
      <g fill="#7db6c8">
      <path d="M13 46h9v9h-9zM13 62h9v9h-9zM74 46h9v9h-9zM74 62h9v9h-9zM34 52h9v9h-9zM53 52h9v9h-9z"/>
      </g>
      <path d="M40 68h16v20H40z" fill="#2563b8"/>
      <path d="M4 86h88v5H4z" fill="#2563b8"/>
    </>
  ),
  'h-steto': (
    <>
      <path d="M22 10v20a17 17 0 0 0 34 0V10" fill="none" stroke="#2563b8" strokeWidth="7" strokeLinecap="round"/>
      <path d="M39 47v16a18 18 0 0 0 36 0v-9" fill="none" stroke="#2563b8" strokeWidth="7"/>
      <circle cx="75" cy="44" r="13" fill="#d8362a"/>
      <circle cx="75" cy="44" r="6" fill="#fff3dc"/>
      <circle cx="22" cy="10" r="5" fill="#2b1a2e"/>
      <circle cx="56" cy="10" r="5" fill="#2b1a2e"/>
    </>
  ),
  'h-ambulance': (
    <>
      <path d="M4 26h56v44H4z" fill="#dfe6f0"/>
      <path d="M60 38h16l16 18v14H60z" fill="#dfe6f0"/>
      <path d="M4 56h88v7H4z" fill="#d8362a"/>
      <path d="M65 43h9l10 11H65z" fill="#7db6c8"/>
      <path d="M34 18h12v8H34z" fill="#3f6fd0"/>
      <path d="M27 34h5v7h7v-7h5v19h-5v-7h-7v7h-5z" fill="#3f6fd0"/>
      <g fill="#2b1a2e">
      <circle cx="22" cy="72" r="10"/>
      <circle cx="74" cy="72" r="10"/>
      </g>
      <g fill="#a6cfdb">
      <circle cx="22" cy="72" r="4"/>
      <circle cx="74" cy="72" r="4"/>
      </g>
    </>
  ),
  'h-coeur': (
    <>
      <path d="M48 86Q6 56 8 32 10 12 28 12q14 0 20 14 6-14 20-14 18 0 20 20 2 24-40 54z" fill="#d8362a"/>
      <path d="M12 48h20l7-14 11 28 8-14h26" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round"/>
    </>
  ),
  'h-maison': (
    <>
      <path d="M6 88V62l18-15 18 15v26z" fill="#f5b32a"/>
      <path d="M2 62l22-19 22 19v5H2z" fill="#ef7d1a"/>
      <path d="M18 70h12v18H18z" fill="#7a4a26"/>
      <path d="M48 80h16" stroke="#2563b8" strokeWidth="4" strokeDasharray="5 4"/>
      <path d="M76 86Q56 60 56 42a20 20 0 0 1 40 0q0 18-20 44z" fill="#17a067"/>
      <path d="M69 32h5v7h5v-7h5v20h-5v-7h-5v7h-5z" fill="#fff"/>
    </>
  ),
  'h-certificat': (
    <>
      <path d="M8 12h72v54H8z" fill="#fff3dc" stroke="#2563b8" strokeWidth="4"/>
      <path d="M20 26h48M20 38h36M20 50h24" stroke="#2563b8" strokeWidth="4"/>
      <path d="M60 62l-6 28 14-8 14 8-6-28z" fill="#3f6fd0"/>
      <circle cx="68" cy="58" r="15" fill="#f2a541"/>
      <path d="M61 58l5 6 10-11" fill="none" stroke="#2b1a2e" strokeWidth="4"/>
    </>
  ),
  'h-medecin': (
    <>
      <circle cx="48" cy="26" r="16" fill="#6b4226"/>
      <path d="M31 26q-2-20 17-20t17 20q-7-9-17-9t-17 9z" fill="#2b1a2e"/>
      <path d="M12 90q0-46 36-46t36 46z" fill="#dfe6f0"/>
      <path d="M38 45h20L48 62z" fill="#17a067"/>
      <path d="M34 47v16a8 8 0 0 0 16 0" fill="none" stroke="#2563b8" strokeWidth="4"/>
      <circle cx="62" cy="68" r="5" fill="#d8362a"/>
    </>
  ),
  'h-lit': (
    <>
      <path d="M6 24v60M90 48v36" stroke="#2563b8" strokeWidth="7" strokeLinecap="round"/>
      <path d="M8 58h80v14H8z" fill="#3f6fd0"/>
      <path d="M36 42q28 0 52 8v8H36z" fill="#1fa07c"/>
      <circle cx="24" cy="46" r="10" fill="#8a5a3a"/>
      <path d="M58 10h4v26h-4z" fill="#2563b8"/>
      <path d="M60 8h16v18a8 8 0 0 1-16 0z" fill="#a6cfdb"/>
    </>
  ),
  'h-dossier': (
    <>
      <path d="M14 14h60v74H14z" fill="#ef7d1a"/>
      <path d="M20 22h48v60H20z" fill="#fff"/>
      <path d="M32 8h24v12H32z" fill="#2563b8"/>
      <path d="M28 34h32M28 46h32M28 58h18" stroke="#2563b8" strokeWidth="4"/>
      <circle cx="68" cy="70" r="16" fill="#17a067"/>
      <path d="M60 70l6 6 11-12" fill="none" stroke="#fff" strokeWidth="5"/>
    </>
  ),
  'h-soins': (
    <>
      <rect x="8" y="34" width="80" height="50" rx="7" fill="#17a067"/>
      <path d="M34 34V22h28v12" fill="none" stroke="#2b1a2e" strokeWidth="6"/>
      <circle cx="48" cy="59" r="17" fill="#fff"/>
      <path d="M48 70q-12-9-11-16 1-6 6-6 4 0 5 4 1-4 5-4 5 0 6 6 1 7-11 16z" fill="#d8362a"/>
    </>
  ),
} as const satisfies Record<string, ReactNode>;

export type NomDessin = keyof typeof DESSINS;

import React from "react";
import { Platform } from "../types";

export type PlatformKey = "AIRBNB" | "BOOKING" | "MAMAES" | "CONTRATO";

/**
 * Normaliza qualquer valor de plataforma para uma chave padronizada
 */
export function getPlatformKey(p?: string | null): PlatformKey {
  if (!p) return "CONTRATO";
  const val = String(p).toLowerCase().trim();
  if (val.includes("air")) return "AIRBNB";
  if (val.includes("book")) return "BOOKING";
  if (val.includes("mam")) return "MAMAES";
  return "CONTRATO";
}

/**
 * SVGs Inline dos Logos com Nome e viewBox ajustado perfeitamente (sem bordas/margens vazias).
 * Isso garante que o logo seja renderizado nítido, grande e legível, sem fundo branco!
 */

// Airbnb: Ícone + Palavra Airbnb integrados em SVG com viewBox exato (4 12 112 36)
export const AirbnbNameSvg: React.FC<{ className?: string }> = ({
  className = "h-5 w-auto",
}) => (
  <svg
    viewBox="4 12.5 112 35.5"
    fill="currentColor"
    className={`inline-block ${className}`}
    aria-label="Airbnb"
  >
    <path
      d="M63.042 21.358a2.264 2.264 0 1 1-2.264-2.264 2.257 2.257 0 0 1 2.264 2.264zm-9.34 4.55v.56a4.353 4.353 0 0 0-3.369-1.395 6.671 6.671 0 0 0-6.739 6.9 6.671 6.671 0 0 0 6.732 6.907 4.232 4.232 0 0 0 3.369-1.429v.593a.478.478 0 0 0 .485.485h2.824V25.4h-2.8a.499.499 0 0 0-.485.485zm0 8.396a3.464 3.464 0 0 1-2.824 1.429c-2.23 0-3.935-1.395-3.935-3.76s1.705-3.76 3.935-3.76a3.558 3.558 0 0 1 2.824 1.429v4.67zm5.4-8.882h3.37v13.1h-3.37V25.4zm49.967-.35a4.353 4.353 0 0 0-3.369 1.395v-7.352h-3.37V38.52h2.823a.499.499 0 0 0 .485-.485v-.593A4.313 4.313 0 0 0 109 38.871a6.691 6.691 0 0 0 6.739-6.9 6.685 6.685 0 0 0-6.739-6.9zM108.5 35.7a3.41 3.41 0 0 1-2.824-1.429V29.6a3.78 3.78 0 0 1 2.824-1.429c2.23 0 3.935 1.395 3.935 3.76s-1.705 3.76-3.935 3.76zm-7.878-4.946v7.803h-3.37v-7.413c0-2.163-.674-3.032-2.58-3.032a3.74 3.74 0 0 0-2.695 1.287v9.124h-3.37V25.4h2.648a.499.499 0 0 1 .485.485v.56a4.798 4.798 0 0 1 3.551-1.395 5.391 5.391 0 0 1 3.659 1.253c1.186.977 1.637 2.23 1.637 4.427zm-20.1-5.68a4.353 4.353 0 0 0-3.369 1.395v-7.352h-3.37V38.52h2.824a.499.499 0 0 0 .485-.485v-.593a4.313 4.313 0 0 0 3.369 1.429 6.691 6.691 0 0 0 6.739-6.9 6.644 6.644 0 0 0-6.739-6.9zM79.96 35.7a3.41 3.41 0 0 1-2.824-1.429V29.6a3.78 3.78 0 0 1 2.824-1.429c2.23 0 3.935 1.395 3.935 3.76s-1.705 3.76-3.935 3.76zm-9.08-10.63a5.344 5.344 0 0 1 1.536.175v3.1s-2.8-.923-4.528 1.044v9.165h-3.37V25.4h2.824a.499.499 0 0 1 .485.485v.56a4.576 4.576 0 0 1 3.032-1.395zM36.14 37.335l-.526-1.253-.802-1.78-.034-.034a359.93 359.93 0 0 0-7.696-15.748l-.108-.2-.83-1.67a10.02 10.02 0 0 0-1.253-1.914 5.627 5.627 0 0 0-4.461-2.129 5.849 5.849 0 0 0-4.461 2.089 12.015 12.015 0 0 0-1.253 1.914l-.943 1.846c-2.695 5.23-5.297 10.52-7.702 15.748l-.034.067c-.2.573-.485 1.16-.768 1.786q-.263.573-.526 1.253a7.83 7.83 0 0 0-.418 3.76 7.413 7.413 0 0 0 4.528 5.782 7.156 7.156 0 0 0 2.824.559 7.911 7.911 0 0 0 .903-.067 9.205 9.205 0 0 0 3.484-1.186 17.642 17.642 0 0 0 4.319-3.625 18.302 18.302 0 0 0 4.319 3.625 9.198 9.198 0 0 0 3.484 1.186 7.925 7.925 0 0 0 .903.067 7.042 7.042 0 0 0 2.824-.559 7.413 7.413 0 0 0 4.528-5.782 6.584 6.584 0 0 0-.317-3.726zm-15.708 1.813c-1.88-2.372-3.1-4.596-3.518-6.483a5.62 5.62 0 0 1-.108-2.123 3.369 3.369 0 0 1 .559-1.462 3.7 3.7 0 0 1 3.066-1.536 3.565 3.565 0 0 1 3.066 1.53 3.369 3.369 0 0 1 .559 1.462 5.6 5.6 0 0 1-.108 2.123c-.418 1.846-1.637 4.043-3.518 6.483zm13.902 1.637a5.175 5.175 0 0 1-3.174 4.043 5.276 5.276 0 0 1-2.642.384 6.853 6.853 0 0 1-2.648-.903 16.274 16.274 0 0 1-3.969-3.369c2.298-2.824 3.693-5.4 4.218-7.702a8.76 8.76 0 0 0 .175-2.965 5.654 5.654 0 0 0-.943-2.372 5.869 5.869 0 0 0-4.919-2.5 5.964 5.964 0 0 0-4.912 2.473 5.654 5.654 0 0 0-.943 2.372 7.237 7.237 0 0 0 .175 2.965c.526 2.298 1.954 4.912 4.218 7.736a15.654 15.654 0 0 1-3.969 3.369 6.853 6.853 0 0 1-2.655.93 5.573 5.573 0 0 1-2.648-.35 5.175 5.175 0 0 1-3.174-4.043 5.768 5.768 0 0 1 .317-2.695c.108-.35.276-.674.45-1.112.243-.56.526-1.152.802-1.745l.034-.067c2.406-5.2 4.98-10.485 7.67-15.647l.1-.25.836-1.604a7.642 7.642 0 0 1 1.004-1.543 3.659 3.659 0 0 1 5.573 0 7.655 7.655 0 0 1 .95 1.53l.836 1.604.1.2c2.648 5.196 5.236 10.485 7.635 15.68v.034c.276.56.526 1.186.802 1.745.175.418.35.768.45 1.112a5.883 5.883 0 0 1 .243 2.695z"
      fill="#FF5A5F"
      fillRule="evenodd"
    />
  </svg>
);

// Booking.com: Palavra Booking.com em SVG com viewBox exato ajustado (sem padding vertical vazio)
export const BookingNameSvg: React.FC<{ className?: string }> = ({
  className = "h-5 w-auto",
}) => (
  <svg
    viewBox="0.08 0.94 5.52 0.96"
    className={`inline-block ${className}`}
    aria-label="Booking.com"
  >
    <defs>
      <clipPath id="bk_A">
        <path d="M589.5 28.972H684V12.937h-94.5z" />
      </clipPath>
      <clipPath id="bk_B">
        <path d="M589.5 12.937H684v16.035h-94.5z" />
      </clipPath>
      <clipPath id="bk_C">
        <path d="M589.5 28.972H684V12.937h-94.5z" />
      </clipPath>
      <clipPath id="bk_D">
        <path d="M589.5 28.656h94.48V12.958H589.5z" />
      </clipPath>
      <clipPath id="bk_E">
        <path d="M589.5 12.937H684v16.035h-94.5z" />
      </clipPath>
      <clipPath id="bk_F">
        <path d="M589.5 28.972H684V12.937h-94.5z" />
      </clipPath>
      <clipPath id="bk_G">
        <path d="M589.5 12.937H684v16.035h-94.5z" />
      </clipPath>
    </defs>
    <g transform="matrix(.05809 0 0 -.05809 -34.141832 2.632382)">
      <g clipPath="url(#bk_F)">
        <g clipPath="url(#bk_G)">
          <path
            d="M626.558 27.217a1.436 1.436 0 1 0 2.872 0 1.437 1.437 0 0 0-2.872 0"
            fill="#38bdf8"
          />
          <path
            d="M649.215 17.64c0 .797.642 1.44 1.433 1.44a1.44 1.44 0 1 0-1.433-1.44"
            fill="#38bdf8"
          />
          <path
            d="M603 18.263c-1.236 0-2.096.982-2.096 2.386s.86 2.384 2.097 2.384c1.243 0 2.112-.98 2.112-2.384 0-1.426-.85-2.386-2.113-2.386zm0 6.867c-2.616 0-4.515-1.885-4.515-4.48s1.9-4.48 4.515-4.48c2.627 0 4.533 1.884 4.533 4.48s-1.906 4.482-4.532 4.482m20.785-4.706a2.136 2.136 0 0 1-.342.483l-.08.083.084.08a3.56 3.56 0 0 1 .36.45l2.3 3.432h-2.804l-1.735-2.685c-.098-.144-.296-.216-.593-.216h-.395v5.076c0 1.015-.633 1.153-1.316 1.153h-1.17l.003-11.98h2.484v3.594h.233c.283 0 .475-.033.564-.187l1.37-2.586c.383-.702.764-.82 1.482-.82h1.903l-1.418 2.344-.94 1.78m12.057 4.726c-1.264 0-2.07-.562-2.522-1.037l-.15-.152-.054.207c-.132.51-.58.788-1.253.788h-1.113l.007-8.653h2.467v3.988c0 .39.05.728.154 1.037.274.935 1.04 1.516 1.997 1.516.77 0 1.07-.407 1.07-1.457v-3.77c0-.896.415-1.315 1.312-1.315h1.174l-.004 5.504c0 2.186-1.067 3.342-3.086 3.342m-7.8-.196h-1.17l.008-8.653h1.247l.044-.002.582.002h.578v.003h.004l.005 7.335c0 .885-.423 1.314-1.298 1.314m-15.345-6.69c-1.236 0-2.097.982-2.097 2.386s.86 2.384 2.098 2.384 2.112-.98 2.112-2.384c0-1.426-.85-2.386-2.112-2.386zm0 6.867c-2.618 0-4.518-1.885-4.518-4.48s1.9-4.48 4.52-4.48 4.533 1.884 4.533 4.48-1.9 4.482-4.533 4.482"
            fill="#ffffff"
          />
        </g>
      </g>
      <g clipPath="url(#bk_C)">
        <g clipPath="url(#bk_D)">
          <g clipPath="url(#bk_E)">
            <path
              d="M665.555 18.263c-1.236 0-2.098.982-2.098 2.386s.862 2.384 2.098 2.384c1.242 0 2.113-.98 2.113-2.384 0-1.426-.85-2.386-2.113-2.386zm0 6.867c-2.618 0-4.517-1.885-4.517-4.48s1.9-4.48 4.517-4.48c2.624 0 4.533 1.884 4.533 4.48s-1.9 4.482-4.533 4.482"
              fill="#38bdf8"
            />
            <path
              d="M644.122 18.644c-1.35 0-1.83 1.176-1.83 2.28 0 .486.123 2.07 1.7 2.07.783 0 1.826-.224 1.826-2.15 0-1.817-.923-2.198-1.697-2.198zm2.978 6.332c-.468 0-.828-.187-1-.528l-.068-.132-.114.1c-.398.344-1.112.753-2.27.753-2.307 0-3.86-1.733-3.86-4.31s1.607-4.376 3.906-4.376c.785 0 1.406.184 1.898.556l.2.143v-.24c0-1.156-.747-1.794-2.102-1.794a4.98 4.98 0 0 0-1.66.306c-.522.158-.83.027-1.04-.498l-.196-.484-.277-.708.17-.09c.868-.46 1.997-.735 3.017-.735 2.1 0 4.554 1.075 4.554 4.1l.01 7.937H647.1"
              fill="#ffffff"
            />
          </g>
        </g>
      </g>
      <g clipPath="url(#bk_A)">
        <g clipPath="url(#bk_B)">
          <path
            d="M593.805 18.362l-2.008.002v2.4c0 .514.2.78.638.842h1.37c.977 0 1.6-.616 1.6-1.613-.001-1.024-.617-1.63-1.6-1.63zm-2.008 6.476v.632c0 .553.234.816.747.85h1.028c.88 0 1.4-.527 1.4-1.41 0-.672-.362-1.457-1.377-1.457h-1.807zm4.572-2.396l-.363.204.317.27c.37.317.986 1.03.986 2.26 0 1.884-1.46 3.1-3.72 3.1h-2.874a1.26 1.26 0 0 1-1.214-1.244v-10.69h4.14c2.513 0 4.135 1.368 4.135 3.487 0 1.14-.524 2.116-1.405 2.612"
            fill="#ffffff"
          />
          <path
            d="M681.107 25.12a3.4 3.4 0 0 1-2.648-1.283l-.178-.226-.14.253c-.458.833-1.244 1.256-2.337 1.256-1.147 0-1.916-.64-2.273-1.02l-.234-.253-.1.333c-.13.48-.557.743-1.203.743h-1.037l-.01-8.62h2.355v3.805a4.26 4.26 0 0 0 .125 1.008c.225.92.843 1.91 1.882 1.81.64-.062.954-.557.954-1.513v-5.11h2.372v3.805a3.45 3.45 0 0 0 .133 1.041c.2.878.836 1.778 1.838 1.778.726 0 .994-.41.994-1.514v-3.85c0-.87.388-1.26 1.26-1.26h1.108l.002 5.503c0 2.2-.968 3.314-2.872 3.314m-21.434-5.824c-.007-.01-1.02-1.077-2.355-1.077-1.216 0-2.444.746-2.444 2.41 0 1.438.952 2.443 2.316 2.443.442 0 .946-.158 1.025-.425l.01-.045a.866.866 0 0 1 .84-.637l1.3-.002v1.128c0 1.488-1.893 2.028-3.166 2.028-2.724 0-4.7-1.896-4.7-4.508s1.954-4.504 4.65-4.504c2.338 0 3.6 1.537 3.622 1.552l.068.084-1.022 1.695-.135-.143"
            fill="#38bdf8"
          />
        </g>
      </g>
    </g>
  </svg>
);

// Contrato: Ícone SVG inline com cores nítidas
export const ContratoIconSvg: React.FC<{ className?: string }> = ({
  className = "w-4 h-4",
}) => (
  <svg
    viewBox="4 2 22 26"
    className={`inline-block ${className}`}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M19 3H8C6.9 3 6 3.9 6 5v20c0 1.1 0.9 2 2 2h14c1.1 0 2-0.9 2-2V8L19 3z"
      fill="#F59E0B"
      stroke="#D97706"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <polygon
      points="19,3 19,8 24,8"
      fill="#FBBF24"
      stroke="#D97706"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <line
      x1="9.5"
      y1="12"
      x2="16.5"
      y2="12"
      stroke="#78350F"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <line
      x1="9.5"
      y1="16"
      x2="20.5"
      y2="16"
      stroke="#78350F"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <line
      x1="9.5"
      y1="20"
      x2="17.5"
      y2="20"
      stroke="#78350F"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Retorna diretamente as informações internas da plataforma (logo, imagem, ícone e texto)
 * sem a tag/span externa envolvente.
 * Usado na janela de criação/edição para manter o tamanho proporcional ajustado.
 */
export const PlatformContent: React.FC<{
  platform: Platform | string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}> = ({ platform, size = "md", className = "" }) => {
  const key = getPlatformKey(platform);

  const config = {
    xs: {
      airbnb: "h-3.5",
      booking: "h-2.5",
      mamaes: "h-3.5",
      iconH: "w-3 h-3",
      text: "text-[9px]",
      gap: "gap-1",
    },
    sm: {
      airbnb: "h-5",
      booking: "h-3.5",
      mamaes: "h-5",
      iconH: "w-3.5 h-3.5",
      text: "text-[11px]",
      gap: "gap-1.5",
    },
    md: {
      airbnb: "h-6",
      booking: "h-4.5",
      mamaes: "h-6",
      iconH: "w-4 h-4",
      text: "text-xs",
      gap: "gap-1.5",
    },
    lg: {
      airbnb: "h-7",
      booking: "h-5.5",
      mamaes: "h-7",
      iconH: "w-5 h-5",
      text: "text-sm",
      gap: "gap-2",
    },
  }[size];

  if (key === "AIRBNB") {
    return <AirbnbNameSvg className={`${config.airbnb} max-w-full w-auto flex-shrink-0 ${className}`} />;
  }

  if (key === "BOOKING") {
    return <BookingNameSvg className={`${config.booking} max-w-full w-auto flex-shrink-0 ${className}`} />;
  }

  if (key === "MAMAES") {
    return (
      <img
        src="/mamaesbaianas_name_tight.png"
        alt="Mamães Baianas"
        className={`${config.mamaes} max-w-full w-auto object-contain brightness-110 drop-shadow flex-shrink-0 ${className}`}
        loading="lazy"
      />
    );
  }

  return (
    <div className={`inline-flex items-center justify-center ${config.gap} flex-shrink-0 ${className}`}>
      <ContratoIconSvg className={`${config.iconH} flex-shrink-0 drop-shadow`} />
      <span className={`font-black tracking-wider uppercase ${config.text} text-emerald-200 whitespace-nowrap`}>
        CONTRATO
      </span>
    </div>
  );
};

export interface PlatformBadgeProps {
  platform: Platform | string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

/**
 * Tag com Ícone e Nome da Plataforma com container delimitador (usado em cards de reserva e agendas).
 * Reduzida para ser discreta, elegante e proporcional ao cabeçalho dos cards.
 */
export const PlatformBadge: React.FC<PlatformBadgeProps> = ({
  platform,
  size = "sm",
  className = "",
}) => {
  const key = getPlatformKey(platform);

  // Escala compacta e elegante para os spans de reserva atual, próxima reserva e calendários
  const config = {
    xs: {
      padding: "px-1.5 py-0.5",
      contentSize: "xs" as const,
    },
    sm: {
      padding: "px-2 py-0.5",
      contentSize: "xs" as const,
    },
    md: {
      padding: "px-2.5 py-1",
      contentSize: "sm" as const,
    },
    lg: {
      padding: "px-3 py-1.5",
      contentSize: "md" as const,
    },
  }[size];

  if (key === "AIRBNB") {
    return (
      <span
        title="Airbnb"
        className={`inline-flex items-center justify-center rounded-lg bg-[#FF385C]/15 border border-[#FF385C]/40 text-[#FF5A5F] shadow-sm select-none transition-all flex-shrink-0 max-w-full overflow-hidden ${config.padding} ${className}`}
      >
        <PlatformContent platform={platform} size={config.contentSize} />
      </span>
    );
  }

  if (key === "BOOKING") {
    return (
      <span
        title="Booking.com"
        className={`inline-flex items-center justify-center rounded-lg bg-[#003580]/40 border border-sky-500/50 shadow-sm select-none transition-all flex-shrink-0 max-w-full overflow-hidden ${config.padding} ${className}`}
      >
        <PlatformContent platform={platform} size={config.contentSize} />
      </span>
    );
  }

  if (key === "MAMAES") {
    return (
      <span
        title="Mamães Baianas"
        className={`inline-flex items-center justify-center rounded-lg bg-amber-500/15 border border-amber-500/40 shadow-sm select-none transition-all flex-shrink-0 max-w-full overflow-hidden ${config.padding} ${className}`}
      >
        <PlatformContent platform={platform} size={config.contentSize} />
      </span>
    );
  }

  // CONTRATO
  return (
    <span
      title="Contrato Direto"
      className={`inline-flex items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 shadow-sm select-none transition-all flex-shrink-0 max-w-full overflow-hidden ${config.padding} ${className}`}
    >
      <PlatformContent platform={platform} size={config.contentSize} />
    </span>
  );
};

export interface PlatformIconProps {
  platform: Platform | string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

/**
 * Apenas o Ícone da Plataforma (quando precisar somente do símbolo):
 * - Airbnb: airbnb_icon.svg
 * - Booking: booking_icon.svg
 * - Mamães: mamaesbaianas_icon.png
 * - Contrato: contrato_icon.svg
 */
export const PlatformIcon: React.FC<PlatformIconProps> = ({
  platform,
  size = "sm",
  className = "",
}) => {
  const key = getPlatformKey(platform);

  const iconSrc = {
    AIRBNB: "/airbnb_icon.svg",
    BOOKING: "/booking_icon.svg",
    MAMAES: "/mamaesbaianas_icon.png",
    CONTRATO: "/contrato_icon.svg",
  }[key];

  const sizeClasses = {
    xs: "w-3 h-3",
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
  }[size];

  return (
    <img
      src={iconSrc}
      alt={key}
      title={key}
      className={`inline-block object-contain flex-shrink-0 select-none ${sizeClasses} ${className}`}
      loading="lazy"
    />
  );
};

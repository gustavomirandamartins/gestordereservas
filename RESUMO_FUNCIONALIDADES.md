# Resumo de Funcionalidades - Gestor de Reservas

**Gestor de Reservas** é uma aplicação web progressiva (PWA styled) desenvolvida para gerenciar de forma unificada as locações e manutenções de duas propriedades ("Costa España" e "Praia do Forte").

## 🌟 Funcionalidades Principais

### 1. Gestão Multi-Unidade
* Suporte nativo para múltiplos apartamentos (atualmente configurado para *Costa España* e *Praia do Forte*).
* Visualização individualizada do status de cada unidade ou visualização combinada no Painel de Administração.

### 2. Painel Administrativo de Acesso Restrito
* Área gerencial protegida por senha de acesso.
* Permite a criação, edição e exclusão de **Reservas** e **Serviços**.
* Visão consolidada (Agenda Geral) de todos os apartamentos em uma única tela.

### 3. Gestão Completa de Reservas (CRUD)
* **Controle de Hóspedes**: Registro de nome do hóspede e quantidade de pessoas.
* **Datas e Horários**: Definição de check-in e check-out com horários flexíveis.
* **Origem da Reserva**: Identificação da plataforma de origem (Airbnb, Booking.com, Direta, etc.).
* **Controle Financeiro**: Registro do valor da reserva (visível apenas no painel admin).

### 4. Sistema de Checklists Operacionais
Cada reserva possui um checklist interativo para acompanhamento de tarefas operacionais diárias:
* Faxina realizada.
* Piscina limpa (Aplicável apenas quando relevante, ex: Praia do Forte).
* Pagamento Entrada e Pagamento Quitação (Exclusivos para reservas na modalidade Contrato).
* Orientações de check-in enviadas.
* Nomes cadastrados na portaria.
* Orientações de check-out enviadas.

### 5. Cálculo Automático de Enxoval
* Sistema inteligente exclusivo para o apartamento *Costa España*.
* Calcula automaticamente a quantidade exata de toalhas, lençóis e itens de cama/banho necessários com base no número de hóspedes e na duração da estadia (diárias).

### 6. Sistema de Agendamento e Calendários
O aplicativo oferece três modos de visualização para facilitar a operação:
* **Calendário Mensal**: Visão macro de ocupação do mês (indicadores visuais para dias ocupados, check-in, check-out e serviços agendados).
* **Calendário Semanal**: Foco operacional dos próximos 7 dias com cards detalhados.
* **Agenda Detalhada (Expandida)**: Lista cronológica vertical de todas as reservas e serviços futuros.

### 7. Gestão de Serviços Essenciais
* Módulo dedicado para agendamento de serviços de apoio (Ex: Faxinas de emergência, reparos gerais, manutenções).
* Serviços aparecem visualmente destacados nos calendários para evitar conflitos com a estadia dos hóspedes.

### 8. Arquitetura Resiliente (Offline-First/Híbrido)
* **Sincronização em Nuvem**: Utiliza Firebase Firestore como banco de dados em tempo real.
* **Persistência Local (Fallback)**: Em caso de falha de conexão (ou expiração de regras de segurança), o app armazena os dados localmente (LocalStorage) e continua funcionando sem travar.

---

## 🛠️ Stack Tecnológica
* **Frontend**: React 19, TypeScript
* **Estilização**: Tailwind CSS + Glassmorphism UI
* **Ícones**: Lucide React
* **Banco de Dados**: Firebase Firestore

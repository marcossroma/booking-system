# Sistema de Reservas com Realtime

Sistema completo de reservas com atualização em tempo real usando React e Supabase.

## Funcionalidades

- **Autenticação completa** - Login/Registro com Supabase Auth
- **Reservas em tempo real** - Atualização instantânea para todos os usuários
- **Controle de concorrência** - Previne conflitos de reserva simultânea
- **Calendário interativo** - Visualização e seleção de datas
- **Status de reservas** - Pendente, Confirmada, Cancelada
- **Gestão de recursos** - CRUD de recursos (salas, quadras, etc.)
- **Interface responsiva** - Funciona em desktop e mobile

## Tecnologias

- **Frontend:** React 18 + Vite
- **Estilização:** Tailwind CSS
- **Backend:** Supabase (PostgreSQL + Auth + Realtime)
- **Ícones:** Lucide React
- **Datas:** date-fns

## Configuração

### 1. Criar projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie um novo projeto
2. Anote a **Project URL** e a **Anon Key**

### 2. Executar o Schema SQL

No Supabase Dashboard:
1. Vá em **SQL Editor**
2. Copie o conteúdo de `supabase/migrations/001_initial_schema.sql`
3. Execute o script

### 3. Configurar variáveis de ambiente

Copie o arquivo de exemplo e configure suas credenciais:

```bash
cp .env.example .env
```

Edite o arquivo `.env`:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-anon-key-aqui
```

### 4. Instalar dependências e rodar

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`

## Estrutura do Projeto

```
booking-system/
├── src/
│   ├── components/       # Componentes reutilizáveis
│   │   ├── BookingForm.jsx
│   │   ├── Calendar.jsx
│   │   ├── Layout.jsx
│   │   ├── ReservationCard.jsx
│   │   ├── ResourceCard.jsx
│   │   ├── TimeSlots.jsx
│   │   └── Toast.jsx
│   ├── contexts/         # Contextos React
│   │   └── AuthContext.jsx
│   ├── hooks/            # Custom hooks
│   │   ├── useReservations.js
│   │   └── useResources.js
│   ├── lib/              # Configurações
│   │   └── supabase.js
│   ├── pages/            # Páginas da aplicação
│   │   ├── BookingPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── LoginPage.jsx
│   │   └── ResourcesPage.jsx
│   ├── styles/           # Estilos CSS
│   │   └── index.css
│   ├── App.jsx
│   └── main.jsx
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── package.json
└── README.md
```

## Banco de Dados

### Tabelas

- **resources** - Recursos reserváveis (salas, quadras, etc.)
- **reservations** - Reservas dos usuários
- **profiles** - Perfis de usuário (criado automaticamente)

### Funcionalidades do Schema

- **Verificação de conflitos** - Trigger impede reservas sobrepostas
- **Controle de concorrência** - Campo `version` para optimistic locking
- **Row Level Security** - Políticas de segurança por usuário
- **Realtime** - Tabelas publicadas para atualizações em tempo real

## Como Funciona o Realtime

1. Quando um usuário cria/atualiza/cancela uma reserva, o Supabase emite um evento
2. Todos os clientes conectados recebem o evento via WebSocket
3. A UI é atualizada automaticamente sem necessidade de refresh

## Controle de Concorrência

O sistema usa **Optimistic Locking** para evitar conflitos:

1. Cada reserva tem um campo `version`
2. Ao atualizar, o sistema verifica se a versão ainda é a mesma
3. Se outro usuário modificou, exibe erro e pede para atualizar

## Criando um Admin

Para tornar um usuário admin, execute no SQL Editor do Supabase:

```sql
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'email-do-usuario@example.com';
```

Admins podem:
- Criar/editar/excluir recursos
- Confirmar/cancelar reservas de qualquer usuário

## Scripts Disponíveis

- `npm run dev` - Servidor de desenvolvimento
- `npm run build` - Build de produção
- `npm run preview` - Preview do build

## Próximos Passos (Sugestões)

- [ ] Notificações por email
- [ ] Reservas recorrentes
- [ ] Integração com calendário externo
- [ ] Relatórios e estatísticas
- [ ] Pagamentos online

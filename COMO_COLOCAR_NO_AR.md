# Sistema CTI — passo a passo para colocar no ar

Leva uns 20 minutos. Faça na ordem. Você vai usar três arquivos:
`sistema-cti-final.zip`, `atualizar_banco.sql` e este guia.

Se você já tinha rodado o arquivo `atualizar_banco.sql` da versão anterior, faça os passos 3, 4 e 5 de novo com os arquivos novos. Não tem problema rodar duas vezes.

## 1. Fechar o cadastro aberto (1 minuto)

Este é o mais urgente. Hoje qualquer pessoa consegue criar uma conta no seu sistema.

1. Entre em supabase.com e abra o seu projeto.
2. No menu da esquerda: **Authentication** > **Sign In / Providers**.
3. Desligue a chave **Allow new users to sign up**.
4. Clique em **Save**.

Seu login continua funcionando. Isso só impede que um estranho crie uma conta sozinho.

## 2. Guardar uma cópia dos dados (5 minutos)

1. No menu da esquerda: **Table Editor**.
2. Clique na tabela **clientes**. Procure o botão **Export** e escolha exportar para CSV.
3. Repita com **equipamentos** e **ordens_servico**.
4. Guarde os três arquivos numa pasta do computador.

O arquivo do passo 3 também guarda sozinho uma cópia dentro do banco. Esta aqui é a cópia de fora, por garantia.

## 3. Atualizar o banco (3 minutos)

1. Abra o arquivo `atualizar_banco.sql` no Bloco de Notas.
2. Selecione tudo (Ctrl+A) e copie (Ctrl+C).
3. No Supabase: **SQL Editor** > **New query**.
4. Cole (Ctrl+V) e clique em **Run**.
5. Se aparecer um aviso de "operação destrutiva", pode confirmar. O arquivo troca as regras de acesso e não apaga dados.

**Deu certo se** aparecer uma tabelinha com o seu e-mail, perfil `admin` e ativo `true`.

**Se alguma linha começar com ATENÇÃO**, ou aparecer um e-mail que você não conhece, tire um print e me mande. O sistema já pode ser usado, mas tem um detalhe para acertar.

**Se aparecer erro em vermelho**, nada foi alterado. Tire um print e me mande.

## 4. Subir o site novo no GitHub (5 minutos)

1. Clique com o botão direito no `sistema-cti-final.zip` e escolha **Extrair tudo**.
2. Abra a pasta `sistema-cti` que apareceu.
3. Entre em github.com e abra o repositório **sistema-cti**.
4. Clique em **Add file** > **Upload files**.
5. Selecione tudo que está dentro da pasta `sistema-cti` (Ctrl+A), incluindo as pastas `css`, `js` e `icones`, e arraste para a página do GitHub.
6. Espere carregar e clique em **Commit changes**.

Os arquivos antigos com o mesmo nome são substituídos. Os `schema_*.sql` antigos podem ficar lá, não atrapalham.

## 5. Vercel (1 minuto)

Não precisa fazer nada. A Vercel publica sozinha em cerca de 1 minuto.

1. Abra o link do sistema que você já usa.
2. Aperte **Ctrl+F5** para carregar a versão nova.

## 6. Conferir (5 minutos)

1. Entre com seu e-mail e senha.
2. A primeira tela deve mostrar quatro botões grandes: Nova OS, Buscar OS, Buscar Cliente, Registrar Lacre.
3. Clique em **Buscar OS** e abra uma OS antiga. Confira se os dados estão certos.
4. Clique em **Nova OS**, escolha um cliente, salve e clique em **Imprimir OS**. Imprima uma folha de verdade e confira no papel.
5. No menu, clique em **Mais** > **Usuários**. Você deve aparecer como Administrador, "Com acesso".
6. No menu, clique em **Mais** > **Exportar e cópia de segurança** > **Baixar cópia completa**. Guarde o arquivo. É a primeira cópia feita pelo próprio sistema.

O botão **Como usar**, no menu, explica o dia a dia em passos curtos. Dá para imprimir e deixar no balcão.

## 7. Criar os outros usuários

Para cada pessoa:

1. Supabase > **Authentication** > **Users** > **Add user** > **Create new user**.
2. Preencha e-mail e senha. Marque **Auto Confirm User**. Clique em **Create user**.
3. No sistema: menu **Mais** > **Usuários**. A pessoa aparece como "Sem acesso".
4. Escreva o nome dela (é o nome que sai na OS), escolha o perfil e clique em **Liberar acesso**.
   - **Administrador**: para o escritório. Faz tudo.
   - **Técnico**: abre OS, vê clientes, registra lacre e vê o estoque do carro. Não apaga nada e não vê vendas.

Para tirar o acesso de alguém, clique em **Bloquear acesso** na mesma tela. Vale na hora.

Cada pessoa troca a própria senha em **Como usar** > **Trocar a minha senha**.

Se a pessoa não aparecer na tela Usuários, rode o `atualizar_banco.sql` de novo e clique em **Atualizar lista**.

## 8. Chaves

Não precisa mexer. O endereço e a chave pública do seu banco já estão no arquivo `js/config.js`.

## 9. Colocar no celular

- **Android (Chrome):** abra o link do sistema, toque nos três pontinhos e em **Adicionar à tela inicial**.
- **iPhone (Safari):** abra o link do sistema, toque no botão de compartilhar e em **Adicionar à Tela de Início**.

Aparece um ícone "CTI" na tela do celular, que abre o sistema em tela cheia.

## Para não parar de funcionar

- O Supabase gratuito desliga o banco quando ninguém usa por alguns dias. Usando toda semana, isso não acontece. Se desligar, é só entrar no Supabase e clicar em **Resume project**.
- Uma vez por mês, baixe a cópia completa (passo 6, item 6). A primeira tela lembra você quando passar de 30 dias.

## Se der problema

- **Uma tela ficou em branco ou parou de funcionar depois de subir a versão nova:** aperte Ctrl+F5. Se continuar, entre no GitHub, abra o arquivo `vercel.json`, clique na lixeira (**Delete file**) e confirme. Esse arquivo é só uma proteção extra e o sistema funciona sem ele. Depois me avise.
- **Aparece "O banco de dados está desatualizado":** rode o `atualizar_banco.sql` de novo (passo 3).
- **Alguém esqueceu a senha:** no Supabase, em **Authentication** > **Users**, apague o usuário da pessoa e crie de novo com outra senha. Depois libere o acesso em **Mais** > **Usuários**. As OS e os clientes não se perdem.
- **Você esqueceu a SUA senha de administrador:** apague e crie de novo o seu usuário no Supabase, do mesmo jeito. Depois abra o **SQL Editor**, cole a linha abaixo trocando o e-mail e o nome, e clique em **Run**:

  ```sql
  insert into perfis (id, email, nome, perfil, ativo)
  select id, email, 'Seu Nome', 'admin', true from auth.users where email = 'seu@email.com'
  on conflict (id) do update set perfil = 'admin', ativo = true;
  ```

- **Excluíram uma OS, um cliente ou um lacre por engano:** nada some de verdade. Tudo que é excluído pelo sistema fica guardado na tabela **lixeira** do Supabase. Me chame que eu ajudo a devolver.

## Só se um dia for criar um banco do zero

1. Crie o projeto no Supabase e crie o seu usuário (passo 7, itens 1 e 2).
2. Rode o arquivo `banco_novo.sql` do mesmo jeito do passo 3.
3. Em **Project Settings** > **API**, copie a **Project URL** e a chave **anon public** para o arquivo `js/config.js`.

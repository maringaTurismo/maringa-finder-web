# Uso do Comparativo Manual

## Preencher uma opção

1. Selecione o cliente, se houver. Banco Safra é opcional; sem cliente, o comparativo mantém somente a marca Maringá.
2. Digite o título da opção e os trechos. Siglas conhecidas de aeroportos e companhias são completadas; o texto informado pode ser revisado.
3. Selecione a classe. O lápis abre um detalhe opcional, como Classe W.
4. Informe data e horários locais. A chegada sugere a primeira data posterior à partida considerando os fusos. Confira a data, especialmente em viagens longas. A indicação +1 dia é calculada automaticamente.
5. A duração é calculada pelos aeroportos, datas e horários. Se necessário, edite o valor; apagá-lo retoma o cálculo. Dados insuficientes ou horários ambíguos exigem conferência.
6. Adicionar trecho preenche o segundo como retorno. Terceiro e seguintes começam sem aeroportos. As companhias são copiadas do trecho anterior.
7. Informe fonte, tarifa e taxas em BRL. Taxas em branco equivalem a zero. O total soma os dois valores.
8. Para viagem internacional, informe o câmbio em BRL por USD. Exemplo: 5,50 significa R$ 5,50 por US$ 1,00. Novas fontes herdam a primeira taxa; ajustes individuais são preservados. USD usa o total com taxas.
9. Preencha a família tarifária, confirme Reembolsável ou Não reembolsável e revise bagagens, assento e item pessoal. Use Detalhe para as condições específicas.
10. Acrescente Regra Tarifária - Observações, se necessário.

Campos ausentes ou inválidos ficam com borda vermelha e mensagem. Não existe valor padrão para reembolso.

## Preencher com imagem do decoder Sabre

1. Abra **Preencher por imagem do Sabre**, abaixo da seleção de cliente.
2. Selecione o print ou clique na área de colagem e pressione Ctrl+V. Use a tabela completa, com cabeçalho e valores legíveis.
3. Confira as datas calculadas a partir de hoje: neste ano ou no próximo. O prazo da tarifa não representa a data da viagem.
4. Confira os trechos e valores reconhecidos. O print original pode ser aberto na própria revisão.
5. Clique em **Preencher campos desta opção**. Se o formulário já tiver dados, marque a confirmação de substituição. As opções adicionadas e o cliente continuam preservados.
6. Revise os campos preenchidos e complete operadora, família tarifária, bagagens e **reembolso obrigatório**. Essas condições não são inferidas de informações ausentes na imagem.
7. Use Adicionar opção, Salvar alterações ou Visualizar Comparativo como no preenchimento manual. Para outra alternativa, importe outra imagem.

Cancelar leitura ou Remover imagem não apaga os dados do formulário. Se a leitura falhar ou deixar lacunas, preencha normalmente. A imagem e o reconhecimento ficam apenas na memória da aba. Na primeira leitura o motor/modelo é carregado do próprio site; não há cobrança de API por consulta.

## Opções e edição

- Adicionar opção salva a alternativa e limpa seus campos, mantendo cliente, informações de viagem e o câmbio como padrão para o próximo preenchimento.
- Editar recupera os dados e apresenta Salvar alterações.
- Visualizar Comparativo também salva o formulário preenchido ou a edição atual. Adicionar opção é opcional.
- O limite é de três opções. Excluir remove uma opção salva; finalize ou descarte um formulário em andamento antes de editar ou excluir outra alternativa.

## Documentação

Preencha os destinos e clique em Pesquisar documentação. Os países estrangeiros são agrupados sem repetição. Confirme se cada país é destino ou conexão/trânsito e revise os textos.

Se a consulta falhar, use Abrir fonte AVP e preencha os campos. Para reaproveitar a extração:

1. Na página AVP correspondente ao país, salve a página como HTML pelo navegador.
2. No bloco desse país, abra Importar página da AVP.
3. Selecione o arquivo `.html` ou `.htm`, de até 5 MB.
4. Confira país, documentação, saúde e informações adicionais. A importação não envia o arquivo para um servidor.

O conteúdo pode ser editado, países podem ser removidos ou desmarcados e há observações gerais para viagens nacionais ou complementos. Os avisos finais obrigatórios não possuem edição na tela.

## Exportar

Em Visualizar Comparativo, confira todas as opções. Os comandos ficam no final:

- Editar comparativo: volta ao formulário com a primeira opção em edição.
- Salvar como PDF: abre a impressão do navegador. Escolha Salvar como PDF; a página está preparada em A4 paisagem.
- Copiar imagem: copia o quadro completo como PNG. Cole com Ctrl+V no editor ou e-mail que aceite imagens. Mantenha a aba ativa e permita o acesso à área de transferência se solicitado.

PDF e imagem são gerados no navegador. Recarregar ou fechar a página apaga o preenchimento da aba; exporte antes de sair.


Atualização 0.2.1: removido o campo de ano. Datas sem ano usam a próxima ocorrência a partir da data atual em Brasília (ano atual ou seguinte), mantendo a sequência dos trechos e a virada de ano na chegada. Datas continuam editáveis no formulário.

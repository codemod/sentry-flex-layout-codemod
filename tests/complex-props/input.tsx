import styled from 'styled-components';

const RowDiv = styled("div")`
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
`;

const ColumnDiv = styled("div")`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  flex-wrap: wrap;
`;

function Layout() {
  return (
    <RowDiv>
      <ColumnDiv>
        <span>Item 1</span>
        <span>Item 2</span>
      </ColumnDiv>
      <span>Sidebar</span>
    </RowDiv>
  );
}

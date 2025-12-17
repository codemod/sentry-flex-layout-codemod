import styled from 'styled-components';

// This should NOT be transformed - no display: flex
const NoFlexDiv = styled("div")`
  background: red;
  padding: 10px;
`;

// This should NOT be transformed - display: block instead of flex
const BlockDiv = styled("div")`
  display: block;
  justify-content: center;
`;

function MyComponent() {
  return (
    <NoFlexDiv>
      <BlockDiv>Content</BlockDiv>
    </NoFlexDiv>
  );
}

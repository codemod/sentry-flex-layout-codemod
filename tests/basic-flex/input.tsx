import styled from 'styled-components';

const CenteredDiv = styled("div")`
  display: flex;
  justify-content: center;
  align-items: center;
`;

function MyComponent() {
  return (
    <CenteredDiv>
      <span>Centered content</span>
    </CenteredDiv>
  );
}

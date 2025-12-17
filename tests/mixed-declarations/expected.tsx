import styled from 'styled-components';import { Flex } from '@sentry/scraps/layout';


// Styled flex component with non-flex properties (they will be dropped)
const MixedDiv = styled("div")`
  display: flex;
  justify-content: flex-end;
  background-color: blue;
  padding: 20px;
`;

// Another flex component


function MyComponent() {
  return (
    <MixedDiv>
      <span>Item 1</span>
      <span>Item 2</span>
    </MixedDiv>
  );
}

function OtherComponent() {
  return (
    <Flex gap="8px" direction="column">
      <div>Child A</div>
      <div>Child B</div>
    </Flex>
  );
}
